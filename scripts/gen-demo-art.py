# Original procedural demo art for Kinetic. Portraits 01-18 (color, editorial shapes), landscapes 19-24 (mono mountains).
import sys, os, math, random
import numpy as np, cv2

out = sys.argv[1]
PAL = [(255,90,31),(36,64,255),(31,122,82),(17,17,16),(241,238,230),(255,196,0),(255,79,154),(212,255,58),(230,226,215)]
def bgr(c): return (c[2],c[1],c[0])

def grain(img, amt=14):
    n = np.random.normal(0, amt, img.shape[:2]).astype(np.int16)
    return np.clip(img.astype(np.int16) + n[..., None], 0, 255).astype(np.uint8)

def halftone(img, color, cx, cy, r, cell=9):
    for y in range(0, img.shape[0], cell):
        for x in range(0, img.shape[1], cell):
            d = math.hypot(x-cx, y-cy)
            if d < r:
                rr = int((1 - d/r) * cell * 0.55) + 1
                cv2.circle(img, (x, y), rr, bgr(color), -1, cv2.LINE_AA)

def portrait(i, w=480, h=640):
    rnd = random.Random(i * 7919)
    bg, a, b, c = rnd.sample(PAL, 4)
    img = np.full((h, w, 3), bgr(bg), np.uint8)
    kind = i % 6
    if kind == 0:   # sun + arch
        cv2.circle(img, (w//2, int(h*0.38)), int(w*0.3), bgr(a), -1, cv2.LINE_AA)
        cv2.rectangle(img, (int(w*0.18), int(h*0.55)), (int(w*0.82), h), bgr(b), -1)
        cv2.ellipse(img, (w//2, int(h*0.55)), (int(w*0.32), int(w*0.32)), 0, 180, 360, bgr(b), -1, cv2.LINE_AA)
    elif kind == 1: # stripes + disc
        for k in range(0, h, 40):
            cv2.rectangle(img, (0, k), (w, k+18), bgr(a), -1)
        cv2.circle(img, (int(w*0.62), int(h*0.45)), int(w*0.34), bgr(b), -1, cv2.LINE_AA)
        halftone(img, c, int(w*0.62), int(h*0.45), int(w*0.34))
    elif kind == 2: # stacked half moons
        for k in range(5):
            y = int(h*0.15 + k*h*0.16)
            cv2.ellipse(img, (w//2, y), (int(w*0.36), int(w*0.18)), 0, 0, 180, bgr([a,b,c][k%3]), -1, cv2.LINE_AA)
    elif kind == 3: # bust silhouette
        cv2.circle(img, (w//2, int(h*0.36)), int(w*0.17), bgr(a), -1, cv2.LINE_AA)
        cv2.ellipse(img, (w//2, h), (int(w*0.42), int(h*0.36)), 0, 180, 360, bgr(a), -1, cv2.LINE_AA)
        cv2.circle(img, (int(w*0.78), int(h*0.16)), int(w*0.1), bgr(b), -1, cv2.LINE_AA)
        halftone(img, c, int(w*0.2), int(h*0.75), int(w*0.45), 11)
    elif kind == 4: # grid of squares, one rotated
        s = w // 4
        for gy in range(0, h, s):
            for gx in range(0, w, s):
                if (gx//s + gy//s) % 2 == 0:
                    cv2.rectangle(img, (gx+8, gy+8), (gx+s-8, gy+s-8), bgr(a), -1)
        pts = cv2.boxPoints(((w/2, h/2), (w*0.5, w*0.5), 20 + i*3)).astype(np.int32)
        cv2.fillPoly(img, [pts], bgr(b), cv2.LINE_AA)
    else:           # waves
        for k in range(9):
            col = bgr([a,b,c][k%3])
            pts = [(x, int(h*0.1 + k*h*0.1 + 24*math.sin(x/40 + k + i))) for x in range(0, w+10, 10)]
            pts += [(w, h), (0, h)]
            cv2.fillPoly(img, [np.array(pts, np.int32)], col, cv2.LINE_AA)
    # a thin frame line and a little index mark
    cv2.rectangle(img, (18, 18), (w-18, h-18), bgr(c), 2, cv2.LINE_AA)
    return grain(img)

def landscape(i, w=1400, h=900):
    rnd = random.Random(i * 104729)
    y, x = np.mgrid[0:h, 0:w]
    img = (215 - 90 * (y / h)).astype(np.float32)  # sky gradient
    sun = (rnd.uniform(0.25, 0.75) * w, rnd.uniform(0.2, 0.4) * h)
    img[(x - sun[0])**2 + (y - sun[1])**2 < (h*0.09)**2] = 245
    for layer in range(5):
        base = h * (0.45 + layer * 0.11)
        amp = h * (0.18 - layer * 0.025)
        ph = rnd.uniform(0, 6.28)
        ridge = base - amp * (0.55*np.sin(x[0]/rnd.uniform(220, 380) + ph) + 0.3*np.sin(x[0]/rnd.uniform(90, 150) + ph*2) + 0.15*np.sin(x[0]/rnd.uniform(30, 50) + ph*3) + 0.6)
        tone = 170 - layer * 38
        mask = y > ridge[None, :]
        img[mask] = tone
        img[mask] += 18 * np.clip(1 - (y[mask] - ridge[np.broadcast_to(x, (h,w))[mask]]) / 160, 0, 1)  # mist on ridge
    img = cv2.GaussianBlur(img, (3, 3), 0)
    g = np.clip(img, 0, 255).astype(np.uint8)
    return grain(cv2.cvtColor(g, cv2.COLOR_GRAY2BGR), 10)

for i in range(1, 19):
    cv2.imwrite(os.path.join(out, f"{i:02d}.webp"), portrait(i), [cv2.IMWRITE_WEBP_QUALITY, 62])
for i in range(19, 25):
    cv2.imwrite(os.path.join(out, f"{i:02d}.webp"), landscape(i), [cv2.IMWRITE_WEBP_QUALITY, 62])
print("ok")
