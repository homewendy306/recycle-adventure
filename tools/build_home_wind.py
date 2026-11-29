"""Create a seamless animated transparent foliage overlay from the campus illustration.
Development only: pip install pillow numpy opencv-python. No runtime dependencies.
"""
from pathlib import Path
from PIL import Image
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
path = ROOT/'assets/img/backgrounds/cyvs-gate-anime.jpg'
rgb = np.asarray(Image.open(path).convert('RGB'))
h,w = rgb.shape[:2]
y,x = np.mgrid[:h,:w].astype(np.float32)
# Polygon coordinates are based on the original 1674 x 940 illustration.
regions = [
    # Foreground shrubs only. All tree crowns, trunks and distant plants
    # are deliberately excluded from the moving overlay.
    ([(0,826),(150,826),(285,940),(0,940)], 6.2, 1.4, 3),
    ([(1674,826),(1550,826),(1450,940),(1674,940)], 6.0, 3.2, 3),
]
hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
# Select plant colors (including sunlit yellow leaves and dark green shadows).
green = ((hsv[:,:,0]>=20)&(hsv[:,:,0]<=100)&(hsv[:,:,1]>=48)).astype(np.uint8)*255
green = cv2.dilate(green,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))
green = cv2.GaussianBlur(green,(0,0),3.0).astype(np.float32)/255
masks=[]; alpha=np.zeros((h,w),np.float32)
for pts,amp,phase,kind in regions:
    region=np.zeros((h,w),np.uint8)
    cv2.fillPoly(region,[np.array(pts,dtype=np.int32)],255)
    region=cv2.GaussianBlur(region,(0,0),9).astype(np.float32)/255
    mask=region*green
    mask[y<810]=0  # Hard safety boundary: all trees and buildings stay static.
    # In shrub beds, retain rooted lower edge. Crowns sway more than trunks.
    if kind==2:
        top=min(p[1] for p in pts);bottom=max(p[1] for p in pts)
        mask*=np.clip((bottom-y)/max(1,(bottom-top)*.6),0,1)
    if kind==1:
        mask*=np.clip((650-y)/160,0,1)
    alpha=np.maximum(alpha,mask)
    masks.append((mask,amp,phase))
alpha8=np.round(alpha*255).astype(np.uint8)
frames=[]
# Each region has a different phase and gently varying local wave. Geometry
# outside the plant masks is untouched; only the transparent overlay animates.
for i in range(40):
    t=2*np.pi*i/40
    dx=np.zeros((h,w),np.float32);dy=np.zeros_like(dx)
    for mask,amp,phase in masks:
        angle=t+phase+x*.006+y*.007
        dx+=amp*mask*np.sin(angle)
        dy+=amp*.30*mask*np.sin(angle+.9)
    warped=cv2.remap(rgb,x-dx,y-dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)
    warped[alpha8==0]=0
    frames.append(Image.fromarray(np.dstack((warped,alpha8))))
out=path.with_name('cyvs-gate-wind.webp')
frames[0].save(out,save_all=True,append_images=frames[1:],duration=105,loop=0,quality=85,method=3,lossless=False)
print(f'{out.name}: {out.stat().st_size/1024/1024:.2f} MiB, {len(frames)} frames')
