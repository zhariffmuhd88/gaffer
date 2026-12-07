import pathlib
src=pathlib.Path('src')
js='\n'.join((src/f).read_text() for f in ['data.js','data_ch.js','data_youth.js','data_stadia.js','data_hist.js','data_mgr.js','data_intl.js','data_ll.js','data_sa.js','data_xl.js','data_edlo.js','data_ned.js','core.js','match.js','shot.js','season.js','transfers.js','ext.js','meta.js','ui.js','ui2.js','ui3.js','dyn.js','ui4.js','diff.js','matchday.js','mdui.js','awards.js','manager.js','links.js','champ.js','youth.js','club.js','history.js','intl.js','intl_ui.js','laliga.js','italy.js','xleagues.js','leagueone.js','jobs.js','aihap.js','lore.js','wff.js','doc2.js','bdo.js','rewards.js','budget.js','depth.js','selection.js','scenario.js','social.js','banter.js','clublife.js','reports.js','extras.js','compare.js','rivalry.js','preseason.js','polish.js','md3d.js','md3dx.js','md3dy.js','md3dz.js','md3dr.js','md3dp.js','md3dc.js','md3ds.js','move.js','photo.js','atmos.js','setp.js','bcast.js','occasion.js','rel.js','offerdue.js','aisquad.js','holiday.js','sstatus.js','subprom.js','chem.js','takeover.js','protest.js','lineup.js','cine.js','cine2.js','gfx1.js','gfx2.js','statue.js','exstaff.js','nathon.js','badges.js','intro.js','theme.js','boot.js'])
css=(src/'style.css').read_text()
html=f'''<title>Gaffer 26/27</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="Retro football management game with real Premier League 2026/27 squads.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans+Condensed:wght@400;500;600;700&family=VT323&display=swap">
<style>
{css}
</style>
<div id="app"><div style="padding:40px;font-family:monospace;color:#ffd23f">Loading GAFFER 26/27...</div></div>
<script>
{js}
</script>
'''
pathlib.Path('gaffer.html').write_text(html)
pathlib.Path('bundle.js').write_text(js)
print(len(html)//1024,'KB')
