"""Prueba de extremo a extremo en un navegador real (opcional).
Requiere:  pip install playwright && playwright install chromium
Uso:       python3 tests/e2e.py [--navegador chromium|firefox|webkit] [--capturas docs/img]
"""
import argparse, functools, http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = argparse.ArgumentParser()
args.add_argument("--navegador", default="chromium")
args.add_argument("--capturas")
opciones = args.parse_args()

class Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

servidor = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Silencioso, directory=RAIZ))
threading.Thread(target=servidor.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{servidor.server_address[1]}/index.html"
fallos = []
def comprobar(nombre, condicion, detalle=""):
    print(("  ok     " if condicion else "  FALLA  ") + nombre + (f"  {detalle}" if detalle and not condicion else ""))
    if not condicion: fallos.append(nombre)
def num(pg, id): return float(pg.locator("#" + id).inner_text().replace("\u2212", "-"))

with sync_playwright() as p:
    nav = getattr(p, opciones.navegador).launch()
    pg = nav.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True).new_page()
    errores = []
    pg.on("pageerror", lambda e: errores.append(str(e)))
    pg.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
    pg.goto(url)
    pg.click("#btn-oscilador"); pg.wait_for_timeout(2400)
    comprobar("el oscilador induce fem y corriente", abs(num(pg, "v-fem")) > 0.05 and abs(num(pg, "v-i")) > 1)
    if opciones.capturas:
        os.makedirs(os.path.join(RAIZ, opciones.capturas), exist_ok=True)
        pg.locator("#lienzo").screenshot(path=os.path.join(RAIZ, opciones.capturas, "escena.png"))
        pg.locator(".instrumentos").screenshot(path=os.path.join(RAIZ, opciones.capturas, "instrumentos.png"))
    pg.click("#btn-reiniciar"); pg.locator("#lienzo").focus()
    for _ in range(6): pg.keyboard.press("ArrowRight")
    pg.wait_for_timeout(600)
    comprobar("seis pulsaciones del teclado mueven el imán 4,5 cm", abs(num(pg, "v-x") - (-12 + 4.5)) < 0.3, str(num(pg, "v-x")))
    # frenado de Lenz: la amplitud decae
    pg.click("#btn-reiniciar")
    pg.evaluate("""()=>{const s=(id,v)=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input'))};
      s('ctl-espiras',500);s('ctl-campo',1.3);s('ctl-resistencia',10);s('ctl-frecuencia',1)}""")
    pg.check("#chk-frenado"); pg.click("#btn-oscilador")
    maximos = []
    for _ in range(3):
        mx = 0
        for _ in range(20):
            pg.wait_for_timeout(50); mx = max(mx, abs(num(pg, "v-x")))
        maximos.append(mx)
    comprobar("con el frenado de Lenz la amplitud decae", maximos[-1] < maximos[0] - 0.3, str(maximos))
    pg.click("#btn-registrar"); pg.click("#btn-registrar")
    with pg.expect_download() as d: pg.click("#btn-exportar")
    lineas = open(d.value.path(), encoding="utf-8-sig").read().splitlines()
    comprobar("el CSV tiene encabezado y dos filas", len(lineas) == 3)
    for ancho, alto in [(1000, 600), (700, 900), (320, 640)]:
        pg.set_viewport_size({"width": ancho, "height": alto}); pg.wait_for_timeout(250)
        comprobar(f"sin desborde horizontal a {ancho} px", pg.evaluate("document.documentElement.scrollWidth") <= ancho)
    comprobar("sin errores en la consola", not errores, str(errores))
    nav.close()
servidor.shutdown()
print("\n" + ("Hay fallos" if fallos else f"E2E correcto en {opciones.navegador}"))
raise SystemExit(1 if fallos else 0)
