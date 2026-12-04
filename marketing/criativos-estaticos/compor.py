import os
from PIL import Image, ImageDraw, ImageFont
H='/tmp/claude-0/-home-user-escalalegal/d65456b8-9335-5faa-8a5e-4bef5461a803/scratchpad/'
B=H+'apple/out/'; R=H+'vendas-reais/'; O=H+'estaticos/dev/'
os.makedirs(O,exist_ok=True)
fonte=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',50)
iph=Image.open(B+'iPhone 17 Pro - Cosmic Orange - Portrait.png').convert('RGBA')
def iphone(tela,nome):
    shot=Image.open(R+tela+'.png').convert('RGBA')
    cor=shot.getpixel((shot.width//2,3)); claro=sum(cor[:3])/3>140; tx='#0c1b33' if claro else 'white'
    c=Image.new('RGBA',iph.size,(0,0,0,0)); t=Image.new('RGBA',(1206,2622),cor)
    d=ImageDraw.Draw(t); d.text((150,92),'9:41',fill=tx,font=fonte)
    d.rounded_rectangle([1000,98,1090,138],radius=12,outline=tx,width=5); d.rounded_rectangle([1010,108,1068,128],radius=6,fill=tx)
    for k,hgt in enumerate([14,22,30,38]): d.rounded_rectangle([880+k*20,138-hgt,892+k*20,138],radius=3,fill=tx)
    t.paste(shot,(0,186))
    m=Image.new('L',t.size,0); ImageDraw.Draw(m).rounded_rectangle([0,0,t.size[0]-1,t.size[1]-1],radius=165,fill=255)
    c.paste(t,(72,69),m); c.alpha_composite(iph); c.save(O+nome+'.png'); print(nome,c.size)
for t in ['q-funcoes','e-dia','e-dia-topo','e-semana','e-publicar']: iphone(t,'i-'+t)
mac=Image.open(B+'MacBook Pro M5 14-inch Space Black.png').convert('RGBA')
for tela in ['d-semana','d-agenda']:
    c=Image.new('RGBA',mac.size,(0,0,0,0)); t=Image.new('RGBA',(3024,1964),'#000')
    t.paste(Image.open(R+tela+'.png').convert('RGBA'),(0,74))
    m=Image.new('L',t.size,0); ImageDraw.Draw(m).rounded_rectangle([0,0,t.size[0]-1,t.size[1]-1],radius=36,fill=255)
    c.paste(t,(418,288),m); c.alpha_composite(mac); c=c.resize((mac.width//2,mac.height//2),Image.LANCZOS); c.save(O+'m-'+tela+'.png'); print(tela,c.size)
# folha de contato
w=[Image.open(O+f) for f in ['i-q-funcoes.png','i-e-dia.png','i-e-dia-topo.png','i-e-semana.png','i-e-publicar.png']]
s=Image.new('RGB',(5*450,920),'#ddd')
for k,im in enumerate(w): s.paste(im.resize((450,920)),(k*450,0),im.resize((450,920)))
s.save(O+'contato.jpg',quality=80)
