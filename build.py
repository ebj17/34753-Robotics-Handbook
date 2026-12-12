import pathlib,sys
src=pathlib.Path(__file__).parent/'src'
html=(src/'shell.html').read_text()
js='\n'.join((src/f).read_text() for f in ['engine.js','ui.js','viz.js','figs.js','figs_extra.js','calcs.js','content.js','guide.js','guide_ctrl.js','extra.js','app.js'])
js=js.replace('</script','<\\/script')
html=html.replace('/*CSS*/',(src/'style.css').read_text()).replace('/*JS*/',js)
out=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else str(pathlib.Path(__file__).parent/'index.html')); out.parent.mkdir(parents=True,exist_ok=True); out.write_text(html); print(out, len(html))
