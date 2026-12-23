# Fotos realistas da biblioteca

**Código FOTOS · versão 1 · 23/12/2026 (Brasília) · app 2026-12-19k**

As fotos saem das peças exatas do 3D do app, no Blender. Não são geradas por IA. A decoração não faz parte do móvel.

1. Instalar uma vez: `pip install bpy pillow` (Python 3.13, bpy 5.3).
2. Na pasta do app: `node ferramentas/fotos/pecas.js` (grava `g.json` ao lado do `foto.py`).
3. Uma foto: `python3 ferramentas/fotos/foto.py <id do modelo> saida.jpg 800 48` (cerca de 30 segundos).
4. Reduzir para 640 × 480 e salvar em `fotos/<id>.jpg`.
5. Olhar a foto. Depois, `node testes/teste-fotos.js --aceitar` e aumentar o `?f=` no `app.js`.

Móvel novo na biblioteca: criar o ambiente dele em `foto.py` (parte das cenas) e fazer a foto.
Regra do Klaus (23/12): móvel branco precisa de contraste, com parede de cor média e sombra marcada.
