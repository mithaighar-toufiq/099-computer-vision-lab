# #099 — Computer Vision Lab (Intermediate)

Real pixel-level image processing on a canvas, entirely local.

## Features
- Upload an image (validated: image type, ~8 MB cap, downscaled to max 640 px) or use the generated synthetic demo image (gradient, sun disc, house block, diagonal).
- Real filters implemented from scratch on pixel arrays: grayscale (luminance weights), invert, **Sobel edge detection**, threshold (adjustable level), box blur (adjustable radius), brightness/contrast.
- 256-bin grayscale histogram of the processed image (log-scaled) and image stats (size, mean intensity, std dev, min/max).
- Download processed PNG; filter/slider settings persist in `localStorage`.

## Run
Open `index.html` directly in a browser (`file://` works). No server or internet needed.

## Tech
Single self-contained HTML file: inline CSS + vanilla JavaScript, Canvas 2D, inline SVG logo, `localStorage`. No CDN, external assets, or APIs. Uploaded images never leave the browser.

## Honest limits
- **Local image processing only (labelled in the UI):** no machine learning, object detection, or face recognition — classical filters only.
- Large images are downscaled for speed; box blur is a simple mean filter (not Gaussian).
- Settings persist, but the uploaded image itself is not stored.

Built by MITHAIGHAR TOUFIQ
