# Re-recording `hover-focus.gif`

The GIF is rendered from `hover-focus.demo.json`; it is never a screenshot.

```bash
pip install pillow
python scripts/make_demo_gif.py --spec docs/demo/hover-focus.demo.json --out docs/demo/hover-focus.gif
```

The renderer rejects a spec that leaks a real path, hostname, ticket id,
employer name or employee id. Keep the example text generic.
