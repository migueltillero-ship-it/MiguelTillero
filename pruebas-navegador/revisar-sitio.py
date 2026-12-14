#!/usr/bin/env python3
"""Revisión rápida del sitio antes de publicar.

Se corre desde la carpeta del repositorio, sin instalar nada (solo Python 3):

    python pruebas-navegador/revisar-sitio.py

No abre navegador ni toca la base de datos: lee los archivos tal como están en
tu computadora. Tarda unos segundos.

Qué mira, y por qué:

  ERRORES (el script termina con código 1, y la revisión automática de GitHub
  sale en rojo):
    · enlaces internos que apuntan a un archivo que no existe;
    · imágenes sin texto alternativo (quien usa lector de pantalla no sabe
      qué hay, y Google tampoco);
    · teléfonos o correos personales que no son los de contacto público: el
      repositorio es público y muchos alumnos son menores;
    · páginas que están en sitemap.xml y a la vez prohibidas en robots.txt
      (se contradicen: una dice «indéxame» y la otra «no entres»).

  AVISOS (se muestran, pero no frenan nada):
    · páginas públicas del sitemap sin <h1> o sin meta description;
    · archivos de más de 8 MB (el repositorio ya pesa cerca de 300 MB y
      GitHub Pages tiene un tope de 1 GB);
    · bloques de JavaScript en línea copiados igual en varias páginas
      (cada copia es una cosa más que corregir a mano cuando algo cambia).
"""
import collections
import hashlib
import os
import re
import sys

# Contacto que SÍ debe verse en el sitio. Si cambias de número o de correo
# público, cámbialo aquí también.
CONTACTO_PUBLICO = {
    "migueltillero@gmail.com",
    "529671836405",
}

LIMITE_MB = 8
BLOQUE_MINIMO = 5000  # caracteres; los scripts más cortos no se comparan

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
CARPETAS_IGNORADAS = {".git", "node_modules", "supabase", "documentacion"}

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

errores, avisos = [], []


def archivos(extensiones):
    for carpeta, subcarpetas, nombres in os.walk(RAIZ):
        subcarpetas[:] = [s for s in subcarpetas if s not in CARPETAS_IGNORADAS]
        for nombre in nombres:
            if nombre.lower().endswith(extensiones):
                ruta = os.path.join(carpeta, nombre)
                yield os.path.relpath(ruta, RAIZ).replace(os.sep, "/")


def leer(ruta):
    with open(os.path.join(RAIZ, ruta), encoding="utf-8-sig", errors="ignore") as f:
        return f.read()


def sin_scripts_en_linea(html):
    return re.sub(r"<script(?![^>]*\bsrc=)[^>]*>.*?</script>", "", html, flags=re.S)


paginas = sorted(archivos((".html",)))
textos = {p: leer(p) for p in paginas}

# 1 · Enlaces internos rotos ---------------------------------------------------
for pagina, html in textos.items():
    for destino in re.findall(r'\s(?:href|src)="([^"#?]+)', sin_scripts_en_linea(html)):
        if re.match(r"^(https?:|mailto:|tel:|data:|javascript:|//|\{)", destino):
            continue
        if "+" in destino or "'" in destino or "${" in destino:
            continue  # se arma con JavaScript; no se puede comprobar aquí
        if destino.startswith("/"):
            ruta = destino.lstrip("/")
            if ruta.startswith("MiguelTillero/"):
                ruta = ruta[len("MiguelTillero/"):]
        else:
            ruta = os.path.normpath(os.path.join(os.path.dirname(pagina), destino))
        if not os.path.exists(os.path.join(RAIZ, ruta)):
            errores.append(f"Enlace roto en {pagina}: «{destino}»")

# 2 · Imágenes sin texto alternativo ------------------------------------------
for pagina, html in textos.items():
    for img in re.findall(r"<img\b[^>]*>", sin_scripts_en_linea(html)):
        if not re.search(r"\balt=", img):
            fuente = re.search(r'src="([^"]*)"', img)
            errores.append(f"Imagen sin alt en {pagina}: {fuente.group(1) if fuente else img[:60]}")

# 3 · Datos personales ---------------------------------------------------------
patron_correo = re.compile(r"[A-Za-z0-9._%+-]+@(?:gmail|hotmail|outlook|yahoo|icloud|live)\.[a-z.]+", re.I)
# Un teléfono se escribe con separadores («967 183 6405»), con +52 delante o
# dentro de un enlace de WhatsApp. Así no se confunden con números del código
# (versiones de archivo como ?v=1790900000, coordenadas de dibujos, etc.).
patron_telefono = re.compile(
    r"(?<![\w.=/])(?<![\d.]\s)(?:\+52[\s-]?\d{10}|(?:\+?52[\s-]?)?\(?\d{3}\)?[\s-]\d{3}[\s-]\d{4})(?![\d.]|\s\d)"
    r"|wa\.me/(\d{10,13})")
for ruta in archivos((".html", ".js", ".md", ".json", ".txt", ".xml")):
    if ruta.startswith("pruebas-navegador/"):
        continue
    texto = leer(ruta)
    vistos = set()
    for correo in patron_correo.findall(texto):
        if correo.lower() not in CONTACTO_PUBLICO and correo.lower() not in vistos:
            vistos.add(correo.lower())
            errores.append(f"Correo personal en {ruta}: {correo}")
    for coincidencia in patron_telefono.finditer(texto):
        telefono = coincidencia.group(0)
        digitos = re.sub(r"\D", "", telefono)
        if len(digitos) == 10:
            digitos = "52" + digitos
        if digitos in CONTACTO_PUBLICO or digitos in vistos or len(set(digitos[-7:])) <= 1:
            continue  # contacto público o ejemplo evidente (961 000 0000)
        vistos.add(digitos)
        errores.append(f"Teléfono que no es el de contacto en {ruta}: {telefono.strip()}")

# 4 · robots.txt contra sitemap.xml -------------------------------------------
publicas = []
if os.path.exists(os.path.join(RAIZ, "sitemap.xml")):
    for url in re.findall(r"<loc>([^<]+)</loc>", leer("sitemap.xml")):
        publicas.append(url.split("/MiguelTillero/", 1)[-1] or "index.html")
if os.path.exists(os.path.join(RAIZ, "robots.txt")):
    prohibidas = [l.split(":", 1)[1].strip().lstrip("/") for l in leer("robots.txt").splitlines()
                  if l.lower().startswith("disallow:")]
    for pagina in publicas:
        if any(p and pagina.startswith(p) for p in prohibidas):
            errores.append(f"{pagina} está en sitemap.xml y prohibida en robots.txt")

# 5 · Páginas públicas sin <h1> o sin descripción -----------------------------
for pagina in publicas:
    html = textos.get(pagina)
    if html is None:
        errores.append(f"sitemap.xml anuncia {pagina}, que no existe")
        continue
    if not re.search(r"<h1\b", html):
        avisos.append(f"{pagina} no tiene <h1> (el título principal que leen Google y los lectores de pantalla)")
    if 'name="description"' not in html:
        avisos.append(f"{pagina} no tiene meta description")

# 6 · Archivos pesados --------------------------------------------------------
for ruta in archivos(("",)):
    tam = os.path.getsize(os.path.join(RAIZ, ruta)) / 1_048_576
    if tam > LIMITE_MB:
        avisos.append(f"{ruta} pesa {tam:.1f} MB")

# 7 · Scripts en línea copiados en varias páginas -----------------------------
copias = collections.defaultdict(list)
for pagina, html in textos.items():
    for bloque in re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, flags=re.S):
        if len(bloque) >= BLOQUE_MINIMO:
            copias[hashlib.md5(bloque.encode()).hexdigest()].append((pagina, len(bloque)))
for lista in copias.values():
    if len(lista) > 1:
        kb = lista[0][1] // 1024
        avisos.append(f"Un mismo script de {kb} KB está copiado en {len(lista)} páginas "
                      f"({', '.join(p for p, _ in lista[:4])}{'…' if len(lista) > 4 else ''})")

# Resultado -------------------------------------------------------------------
print(f"Revisadas {len(paginas)} páginas.\n")
for titulo, lista, marca in (("Errores", errores, "✗"), ("Avisos", avisos, "·")):
    if lista:
        print(f"{titulo} ({len(lista)}):")
        for linea in lista:
            print(f"  {marca} {linea}")
        print()
if errores:
    print("Hay errores: corrígelos antes de publicar.")
    sys.exit(1)
print("Sin errores ✓" + (" (revisa los avisos cuando puedas)" if avisos else ""))
