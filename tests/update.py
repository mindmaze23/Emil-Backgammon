"""Exercise a real worker upgrade on localhost without touching the deployed game."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit

class Handler(SimpleHTTPRequestHandler):
    release = 'first'
    def log_message(self,*args): pass
    def do_GET(self):
        path=urlsplit(self.path).path
        if path not in ('/sw.js','/','/index.html'):
            return super().do_GET()
        body=Path('sw.js' if path=='/sw.js' else 'index.html').read_text()
        body=body.replace('emil-club-mobile-', 'emil-club-'+self.release+'-').replace('<html ',f'<html data-test="{self.release}" ')
        self.send_response(200)
        self.send_header('Content-Type','application/javascript' if path=='/sw.js' else 'text/html; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.end_headers()
        self.wfile.write(body.encode())

server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    page=browser.new_page(viewport={'width':360,'height':800})
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_function("!!navigator.serviceWorker.controller")
    page.evaluate("localStorage.setItem('saved_test','yes')")
    Handler.release='second'
    for _ in range(2):
        with page.expect_navigation():
            page.click('#updateClub')
        assert page.locator('html').get_attribute('data-test')=='second'
        assert page.evaluate("localStorage.getItem('saved_test')")=='yes'
    page.context.set_offline(True)
    page.click('#updateClub')
    assert 'אין חיבור' in page.inner_text('#updateStatus')
    browser.close()
server.shutdown()
