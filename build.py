import pathlib,sys
src=pathlib.Path(__file__).parent/'src'
html=(src/'shell.html').read_text()
# KaTeX 0.16 (MIT, src/vendor/KATEX_LICENSE) is inlined so the page keeps working offline; fonts are embedded in katex.inline.css
js='\n;\n'.join((src/f).read_text() for f in ['vendor/katex.min.js','vendor/auto-render.min.js','engine.js','sym.js','ui.js','viz.js','figs.js','figs_extra.js','calcs.js','content.js','guide.js','guide_ctrl.js','guide_motor.js','guide_maths.js','extra.js','calcs_sym.js','calcs_angvel.js','calcs_traj.js','calcs_calculus.js','calcs_ikf.js','calcs_atan2.js','app.js'])
js=js.replace('</script','<\\/script')
css=(src/'vendor'/'katex.inline.css').read_text()+'\n'+(src/'style.css').read_text()
html=html.replace('/*CSS*/',css).replace('/*JS*/',js)
out=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else str(pathlib.Path(__file__).parent/'index.html')); out.parent.mkdir(parents=True,exist_ok=True); out.write_text(html); print(out, len(html))
