# Buzón

Aquí deja el propietario lo que baja: modelos 3D (`.zip`, `.glb`), imágenes,
sonidos. Una carpeta por cosa:

```text
buzon/
  gato-guerrero/
    FICHA.md
    (el archivo descargado)
```

Copia [FICHA-PLANTILLA.md](FICHA-PLANTILLA.md) como `FICHA.md`. Si no la
rellenas, la IA la rellena y te pregunta lo que falte; el enlace solo lo sabes tú.

**Los archivos descargados no se suben a Git** (pesan mucho): solo las fichas.

## Qué modelos convienen

- Licencia **CC0** o **CC BY** (esta obliga a citar al autor). Evitar «NC».
- Mejor con **esqueleto o animaciones** («Rigged», «Animated»): pueden andar y
  atacar. Sin ellos solo se mueve el cuerpo entero.
- Preferir formato **glTF / GLB**.

## Lo que hace la IA con un modelo

Trabaja sobre una copia: lo aligera (el juego necesita archivos pequeños; el gato
pasó de unos 93 MB a 0,5 MB), lo prueba en la partida y solo lo publica con la
licencia comprobada y el visto bueno del propietario.
