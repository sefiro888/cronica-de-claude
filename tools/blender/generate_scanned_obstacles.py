"""Assemble real 3D scans into small breakable board obstacles.

Source meshes are local copies of CC0 Poly Haven models listed in
docs/OBSTACULOS-3D.md. Exported GLBs are small and orbitable; every component
is an independent mesh so ObstacleRupture can scatter them on impact.
"""
from pathlib import Path
import math
import sys

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'assets-source' / 'polyhaven'
OUT = ROOT / 'public' / 'assets' / 'obstacles'
PREVIEWS = ROOT / 'artifacts' / 'blender'
OUT.mkdir(parents=True, exist_ok=True)
PREVIEWS.mkdir(parents=True, exist_ok=True)
MESH_CACHE = {}
WHOLE_CACHE = {}


def clear():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)


def import_part(asset, index, name, center, size, yaw=0, tilt=0, pigment=None):
    """Import a mesh from a CC0 glTF and move its lowest point onto the tile."""
    if asset not in MESH_CACHE:
        path = SOURCE / asset / f'{asset}.gltf'
        previous = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(path))
        imported = [obj for obj in bpy.data.objects if obj not in previous and obj.type == 'MESH']
        imported.sort(key=lambda item: item.name)
        MESH_CACHE[asset] = []
        for obj in imported:
            mesh = obj.data.copy()
            mesh.transform(obj.matrix_world)
            if asset == 'rock_07':
                for mat in mesh.materials:
                    if mat and mat.use_nodes:
                        shader = mat.node_tree.nodes.get('Principled BSDF')
                        if shader:
                            for socket, value in (('Roughness', .92), ('Metallic', 0.0)):
                                for link in tuple(mat.node_tree.links):
                                    if link.to_socket == shader.inputs[socket]:
                                        mat.node_tree.links.remove(link)
                                shader.inputs[socket].default_value = value
            MESH_CACHE[asset].append(mesh)
            bpy.data.objects.remove(obj, do_unlink=True)
    if index == -1 and asset not in WHOLE_CACHE:
        parts = []
        for mesh in MESH_CACHE[asset]:
            item = bpy.data.objects.new('temporary joined scan', mesh.copy())
            bpy.context.collection.objects.link(item)
            parts.append(item)
        bpy.ops.object.select_all(action='DESELECT')
        for item in parts: item.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        WHOLE_CACHE[asset] = parts[0].data.copy()
        bpy.data.objects.remove(parts[0], do_unlink=True)
    if index >= len(MESH_CACHE[asset]):
        raise ValueError(f'{asset}: expected mesh {index}, found {len(MESH_CACHE[asset])}')
    chosen = bpy.data.objects.new(name, (WHOLE_CACHE[asset] if index == -1 else MESH_CACHE[asset][index]).copy())
    bpy.context.collection.objects.link(chosen)
    if pigment:
        for i, original in enumerate(chosen.data.materials):
            if not original or not original.use_nodes:
                continue
            material = original.copy()
            chosen.data.materials[i] = material
            for node in material.node_tree.nodes:
                if node.type == 'TEX_IMAGE' and node.image and 'diff' in node.image.name.lower():
                    node.image = bpy.data.images.load(str(SOURCE / asset / 'textures' / f'{pigment}_rock.png'), check_existing=True)
            shader = material.node_tree.nodes.get('Principled BSDF')
            if shader:
                shader.inputs['Roughness'].default_value = .73 if pigment == 'frost' else .34
    chosen.dimensions = size
    bpy.context.view_layer.objects.active = chosen
    if chosen.data.shape_keys:
        chosen.shape_key_clear()
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    chosen.data.calc_loop_triangles()
    current_tris = len(chosen.data.loop_triangles)
    budget = 12000 if max(size) > .5 else 3500
    if current_tris > budget:
        bpy.ops.object.select_all(action='DESELECT')
        chosen.select_set(True)
        modifier = chosen.modifiers.new('game distance LOD', 'DECIMATE')
        modifier.ratio = budget / current_tris
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    chosen.rotation_euler = (tilt, 0, yaw)
    bpy.context.view_layer.update()
    corners = [chosen.matrix_world @ Vector(v) for v in chosen.bound_box]
    bottom = min(point.z for point in corners)
    mid_x = (min(point.x for point in corners) + max(point.x for point in corners)) / 2
    mid_y = (min(point.y for point in corners) + max(point.y for point in corners)) / 2
    chosen.location += Vector((center[0] - mid_x, center[1] - mid_y, center[2] - bottom))
    return chosen


def buried_vein(name, location, scale, color):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color,1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color,1)
    shader.inputs['Roughness'].default_value = .31
    shader.inputs['Emission Color'].default_value = (*color,1)
    shader.inputs['Emission Strength'].default_value = .38
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj


def small_fungus(name, x, y, height, radius):
    stem = bpy.data.materials.new(name + ' fibrous stem')
    stem.diffuse_color = (.30,.26,.23,1)
    stem.use_nodes = True
    stem.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.30,.26,.23,1)
    cap = bpy.data.materials.new(name + ' amethyst cap')
    cap.diffuse_color = (.17,.09,.22,1)
    cap.use_nodes = True
    cap_shader = cap.node_tree.nodes.get('Principled BSDF')
    cap_shader.inputs['Base Color'].default_value = (.17,.09,.22,1)
    cap_shader.inputs['Roughness'].default_value = .58
    gills = bpy.data.materials.new(name + ' phosphor gills')
    gills.diffuse_color = (.63,.45,.28,1)
    gills.use_nodes = True
    shader = gills.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (.63,.45,.28,1)
    shader.inputs['Emission Color'].default_value = (.42,.24,.10,1)
    shader.inputs['Emission Strength'].default_value = .25
    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=radius*.30, radius2=radius*.17,
                                    depth=height, location=(x,y,height/2+.03))
    bpy.context.object.name = name + ' stalk'
    bpy.context.object.data.materials.append(stem)
    bpy.context.object.rotation_euler = (.09,0,.08)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14,
                                         location=(x,y,height+.03))
    bpy.context.object.name = name + ' uneven cap'
    bpy.context.object.scale = (radius,radius*.92,radius*.46)
    bpy.context.object.data.materials.append(cap)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8,
                                         location=(x,y,height+.005))
    bpy.context.object.name = name + ' underside'
    bpy.context.object.scale = (radius*.82,radius*.75,radius*.08)
    bpy.context.object.data.materials.append(gills)


def build(kind):
    if kind == 'stone':
        import_part('rock_moss_set_01',2,'eroded citadel stone',(0,.04,.015),(.64,.57,.65),-.22)
        import_part('rock_moss_set_01',4,'fallen face',(-.28,-.20,.02),(.32,.25,.23),.67,.20)
    elif kind == 'basalt':
        import_part('rock_07',0,'heat fractured volcanic rock',(0,.05,.02),(.68,.59,.70),.12)
        import_part('rock_07',0,'fractured volcanic side',(.27,-.19,.02),(.30,.27,.25),-.49)
    elif kind == 'moss':
        for i, loc, size, yaw in [
            (0,(-.20,.08,.02),(.45,.43,.54),.16),
            (2,(.22,.08,.02),(.40,.40,.46),-.47),
            (4,(0,-.27,.02),(.32,.24,.22),.7),
        ]: import_part('rock_moss_set_01',i,f'moss covered megalith {i}',loc,size,yaw)
    elif kind == 'sand':
        import_part('namaqualand_rocks_01',1,'desert sandstone outcrop',(0,.07,.02),(.69,.59,.66),-.25)
        import_part('namaqualand_rocks_01',2,'desert fallen fragment',(-.30,-.18,.02),(.27,.25,.23),.55)
    elif kind == 'sandstone':
        import_part('namaqualand_rocks_01',0,'temple foundation stone',(0,.07,.02),(.66,.56,.65),.27)
        import_part('namaqualand_rocks_01',3,'temple broken shard',(.29,-.17,.02),(.27,.28,.27),-.55)
    elif kind == 'tide':
        import_part('wooden_barrels_01',0,'salt stained cargo barrel',(-.15,.07,.02),(.35,.35,.69),.20)
        import_part('wooden_barrels_01',1,'overturned cargo barrel',(.24,.06,.02),(.34,.35,.48),-.24,1.5)
        import_part('wooden_barrels_01',2,'broken driftwood',(.03,-.25,.02),(.47,.18,.09),.48)
    elif kind == 'forest':
        import_part('tree_stump_01',0,'ancient rooted stump',(0,0,.015),(.80,.75,.70),.12)
    elif kind == 'colossos':
        import_part('namaqualand_rocks_01',1,'amber valley monolith',(0,.05,.02),(.68,.61,.71),-.31)
        import_part('namaqualand_rocks_01',1,'broken sediment at foot',(.28,-.21,.02),(.30,.24,.22),.58)
        buried_vein('amber lodged in the fracture',(-.07,-.225,.35),(.045,.016,.17),(.83,.37,.075))
    elif kind == 'ice':
        import_part('rock_moss_set_01',2,'glacial moraine',(0,.03,.01),(.65,.56,.64),-.19,pigment='frost')
        import_part('rock_moss_set_01',4,'frozen broken stone',(.31,-.18,.01),(.34,.28,.25),.53,pigment='frost')
        import_part('rock_moss_set_01',0,'leaning blue ice formation',(-.25,-.11,.02),(.31,.27,.54),.37,.19,pigment='frost')
    elif kind == 'glaze':
        import_part('rock_moss_set_01',2,'jade quarry boulder',(0,.04,.01),(.60,.54,.50),-.16,pigment='jade')
        import_part('antique_ceramic_vase_01',0,'fallen imperial vessel',(.20,-.20,.01),(.32,.33,.45),.45,.95)
        import_part('rock_moss_set_01',4,'jade offcut',(-.29,-.20,.01),(.28,.25,.24),.4,pigment='jade')
    elif kind == 'forge':
        import_part('rock_07',0,'slag and furnace stone',(0,.04,.01),(.62,.54,.40),.24)
        import_part('large_iron_gate',2,'fallen iron gate',(-.18,-.07,.04),(.35,.18,.65),-.19,.28)
        import_part('large_iron_gate',3,'torn gate half',(.22,.04,.04),(.32,.16,.53),.52,-.23)
        import_part('ornate_war_hammer',0,'discarded smith hammer',(.11,-.28,.05),(.39,.11,.18),.65,.15)
    elif kind == 'corsair':
        import_part('wooden_barrels_01',0,'ship cargo barrel',(-.19,.06,.02),(.36,.34,.65),.23)
        import_part('wooden_barrels_01',1,'tumbled supply barrel',(.24,.09,.02),(.36,.33,.41),-.46,1.35)
        import_part('wooden_handle_saber',0,'lost corsair saber',(.03,-.28,.02),(.55,.13,.09),.33,.19)
    elif kind == 'dwarf':
        import_part('rock_moss_set_01',2,'deep gate foundation',(0,.04,.01),(.64,.57,.45),-.15)
        import_part('large_iron_gate',2,'broken gate leaf',(-.15,.06,.02),(.34,.17,.62),.1,.20)
        import_part('large_iron_gate',3,'gate ironwork',(.20,.03,.02),(.30,.14,.53),-.35,-.18)
        import_part('ornate_war_hammer',0,'fallen gate hammer',(.03,-.29,.02),(.37,.11,.16),.49,.18)
    elif kind == 'orc':
        import_part('rock_07',0,'war camp basalt',(0,.04,.01),(.64,.57,.55),.18)
        import_part('kite_shield',-1,'captured battle shield',(-.19,-.40,.02),(.38,.13,.54),.21,.32)
        import_part('ornate_war_hammer',0,'brutal war hammer',(.26,-.39,.02),(.41,.14,.23),-.47,.33)
    elif kind == 'goblin':
        import_part('rock_07',0,'collapsed furnace slag',(0,.04,.01),(.60,.54,.37),-.22)
        import_part('rusted_wheel_rim_01',0,'rusted machine wheel',(-.21,-.16,.02),(.40,.16,.47),.3,.33)
        import_part('large_iron_gate',2,'salvaged iron grille',(.23,.05,.02),(.30,.15,.45),-.32,-.15)
    elif kind == 'mycelium':
        import_part('root_cluster_01',0,'woven mycelium roots',(0,.03,.01),(.73,.65,.49),-.12)
        import_part('rock_moss_set_01',4,'damp cavern stone',(-.23,-.10,.01),(.36,.34,.30),.34)
        small_fungus('elder fruiting body',.14,.06,.47,.16)
        small_fungus('small fruiting body',-.22,-.13,.28,.11)
    elif kind == 'centaur':
        import_part('dead_tree_trunk',0,'fallen steppe trunk',(0,0,.01),(.77,.35,.30),.45,.16)
        import_part('root_cluster_01',0,'uprooted grassland roots',(-.27,-.11,.01),(.42,.39,.39),-.33)
        import_part('dry_branches_medium_01',0,'dry broken branches',(.25,.09,.01),(.32,.33,.31),.31)
    elif kind == 'minotaur':
        import_part('namaqualand_rocks_01',0,'labyrinth corner block',(-.12,.06,.01),(.48,.58,.59),-.08)
        import_part('namaqualand_rocks_01',1,'fallen maze wall',(.14,.08,.01),(.45,.50,.53),.31)
        import_part('namaqualand_rocks_01',3,'broken threshold',(.03,-.21,.01),(.53,.25,.19),-.34)
    elif kind == 'colossos-fossil':
        import_part('namaqualand_rocks_01',1,'exposed prehistoric stratum',(0,.05,.01),(.68,.61,.64),-.31)
        import_part('lambis_shell',0,'marine shell fossil',(.15,-.24,.16),(.38,.34,.40),.26,.42)
        import_part('namaqualand_rocks_01',3,'sedimentary fragment',(-.29,-.18,.01),(.28,.26,.21),.55)
        buried_vein('amber lodged by fossil',(-.24,-.24,.36),(.04,.015,.11),(.73,.37,.09))
    else:
        raise ValueError(kind)


def export(kind):
    clear()
    MESH_CACHE.clear()
    WHOLE_CACHE.clear()
    build(kind)
    tris = 0
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            obj.data.calc_loop_triangles()
            tris += len(obj.data.loop_triangles)
    print('TRIANGLES',kind,tris)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=str(OUT / f'{kind}-scan.glb'), export_format='GLB',
                              use_selection=True, export_apply=True, export_lights=False,
                              export_cameras=False)
    print('EXPORTED',kind,(OUT / f'{kind}-scan.glb').stat().st_size)
    # Capture a clean studio reference. These objects never ship in the GLB.
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.object.light_add(type='AREA', location=(-2,-3,4))
    bpy.context.object.data.energy = 550
    bpy.context.object.data.size = 3
    bpy.ops.object.camera_add(location=(1.65,-2.4,1.75))
    camera = bpy.context.object
    camera.rotation_euler = (Vector((0,0,.32))-camera.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.camera = camera
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 24
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.filepath = str(PREVIEWS / f'{kind}-scan.png')
    bpy.ops.render.render(write_still=True)


styles = ('stone','basalt','moss','sand','sandstone','tide','forest','colossos','ice','glaze','forge',
          'corsair','dwarf','orc','goblin','mycelium','centaur','minotaur','colossos-fossil')
selected = tuple(sys.argv[sys.argv.index('--') + 1:]) if '--' in sys.argv else styles
for name in selected:
    export(name)
