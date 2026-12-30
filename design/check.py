import re,glob,subprocess,sys
for p in sorted(glob.glob(sys.path[0]+'/project/*.dc.html')):
    t=open(p).read(); k=t.rindex('<script'); js=t[t.index('>',k)+1:t.rindex('</script>')]
    r=subprocess.run(['node','--check','-'],input='class DCLogic{};'+js,text=True,capture_output=True); print(p.split('/')[-1],'ok' if r.returncode==0 else r.stderr[:500])
