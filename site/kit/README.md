# ManageGo object kit

One family of objects, one material story, one camera idea. The same objects are meant for the site, ads and the brand book.

## Materials

Travertine, porcelain, paper, brass, brushed gold, emerald glass, ink enamel and emerald enamel. All are physically based (`MeshPhysicalMaterial`) with procedural texture: travertine bedding and pores, brushed metal grain, paper tooth and ruled ledger lines.

## Light and camera

- A low grazing key light from the left shows the texture, with soft shadows on a curved cyclorama sweep.
- There is a faint rim light, and no glossy studio flood.
- Each object has a timeline `t` from 0 to 1. Its layers assemble while the camera moves slowly from a macro view to the final framing. The finished object is the payoff at `t = 1`.

## Objects

| Name | What it is | Backdrop |
| --- | --- | --- |
| `tower` | Travertine floors on an ink enamel plinth, brushed gold crown | cream |
| `tower-dusk` | The same tower at dusk, floors lit from within | ink |
| `units` | Brushed gold cubes settling into a travertine tray | cream |
| `ledger` | Ledger with gilded page edges, ink enamel cover closing, emerald ribbon | ink |
| `ledger-open` | Open ledger, ruled pages turning | cream |
| `key` | Brass pin-tumbler house key with an emerald enamel tag | cream |
| `keyring` | Three brass keys on one ring | cream |
| `lintel` | Emerald glass lintel on travertine pillars engraved Yardi and Rent Manager | cream |
| `cornerstone` | Travertine courses, the middle one engraved 2008 | cream |
| `unit` | One brushed gold cube on a travertine plinth | cream |
| `lock` | Brushed brass padlock, shackle closing | cream |

## Rendering

`render.html` renders one object to a PNG in the browser:

```
kit/render.html?object=tower&w=1500&h=1200&t=1&post=1
```

- `w` and `h` set the size in pixels, so the same object can be rendered at ad sizes (for example 1080×1350 or 1200×628) or book sizes.
- `t` sets the point on the timeline (0 is the macro start, 1 is the finished object).
- `post=1` adds ambient occlusion and depth of field.
- After `window.__kitReady` resolves, `window.__kitRender(t)` returns a PNG data URL.

The site uses pre-rendered output only. There is no WebGL at runtime:

- `assets/renders/<name>.webp` is the final still at 1500×1200.
- `assets/renders/seq/<name>/00.webp` to `11.webp` is a 12-frame sequence at 1000×800. The site scrubs it as the reader scrolls, then swaps to the still.
