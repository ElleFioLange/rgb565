// This file holds the main code for plugins. Code in this file has access to
// the *figma document* via the figma global object.
// You can access browser APIs in the <script> tag inside "ui.html" which has a
// full browser environment (See https://www.figma.com/plugin-docs/how-plugins-run).

const uiConfig = {
  width: 420,
  height: 328,
  themeColors: true,
};

function rgb888to565(color: { r: number; g: number; b: number }) {
  let { r, g, b } = color;

  r = Math.round(r * 255);
  r = Math.round((r / 255) * 31);
  r = r / 31;
  g = Math.round(g * 255);
  g = Math.round((g / 255) * 63);
  g = g / 63;
  b = Math.round(b * 255);
  b = Math.round((b / 255) * 31);
  b = b / 31;

  return { r, g, b, a: 1 };
}

async function convertImageData(bytes: Uint8Array) {
  figma.showUI(__html__, { visible: false });
  figma.ui.postMessage(bytes);

  const newBytes: Uint8Array = await new Promise((res) => {
    figma.ui.onmessage = (value) => res(value);
  });

  figma.showUI(__html__, uiConfig);
  figma.ui.onmessage = handleUIMessage;

  return newBytes;
}

async function convertPaint(paint: Paint) {
  // Convert solid colors
  if (paint.type === "SOLID") {
    const color = rgb888to565(paint.color);

    return {
      ...paint,
      color,
    };
    // Convert gradient stops
  } else if (
    paint.type === "GRADIENT_ANGULAR" ||
    paint.type === "GRADIENT_DIAMOND" ||
    paint.type === "GRADIENT_LINEAR" ||
    paint.type === "GRADIENT_RADIAL"
  ) {
    const colorStops = JSON.parse(JSON.stringify(paint.gradientStops));

    const convertedColorStops = colorStops.map((stop: ColorStop) => {
      const color = rgb888to565(stop.color);
      return { ...stop, color };
    });

    return {
      ...paint,
      gradientStops: convertedColorStops,
    };
  } else if (paint.type === "IMAGE" && paint.imageHash) {
    const image = figma.getImageByHash(paint.imageHash);
    if (!image) return;

    const bytes = await image.getBytesAsync();
    const newBytes = await convertImageData(bytes);

    const newPaint = JSON.parse(JSON.stringify(paint));
    newPaint.imageHash = figma.createImage(newBytes).hash;
    return newPaint;
  }
}

async function handleUIMessage(message: string) {
  if (message == "convert-colors") {
    console.log("Converting colors");

    for (const node of figma.currentPage.selection) {
      if ("fills" in node && typeof node.fills == "object") {
        const fills = JSON.parse(JSON.stringify(node.fills));

        const convertedFills = await Promise.all(
          fills.map(async (fill: Paint) => {
            return convertPaint(fill);
          })
        );

        node.fills = convertedFills;
        console.log("Converted fills");
      }
      if ("strokes" in node && typeof node.strokes == "object") {
        const strokes = JSON.parse(JSON.stringify(node.strokes));

        const convertedStrokes = await Promise.all(
          strokes.map(async (stroke: Paint) => {
            return convertPaint(stroke);
          })
        );

        node.strokes = convertedStrokes;
        console.log("Converted strokes");
      }
      console.log("Converted colors");
    }
  } else if (message == "convert-as-image") {
    console.log("Converting as an image");

    const frame = figma.createFrame();
    const clones = figma.currentPage.selection.map((node) => node.clone());

    let bounding = null;

    for (const node of clones) {
      if (!node.absoluteBoundingBox) return;
      const { width, height, x, y } = node.absoluteBoundingBox;
      if (bounding == null) {
        bounding = {
          t: y,
          r: width + x,
          b: height + y,
          l: x,
        };
      } else {
        bounding = {
          t: Math.min(bounding.t, y),
          r: Math.max(bounding.r, width + x),
          b: Math.max(bounding.b, height + y),
          l: Math.min(bounding.l, x),
        };
      }
    }

    if (bounding == null)
      throw new Error(
        "Unable to get bounding coordinates for the selected objects"
      );

    frame.x = bounding.l;
    frame.y = bounding.t;
    frame.resize(bounding.r - bounding.l, bounding.b - bounding.t);

    clones.forEach((clone) => {
      clone.x -= bounding.l;
      clone.y -= bounding.t;
      frame.appendChild(clone);
    });

    const bytes = await frame.exportAsync();
    const newBytes = await convertImageData(bytes);

    frame.remove();

    const image = figma.createImage(newBytes);
    const container = figma.createRectangle();
    container.x = bounding.l;
    container.y = bounding.t;
    container.resize(bounding.r - bounding.l, bounding.b - bounding.t);
    const fills = JSON.parse(JSON.stringify(container.fills));
    fills.push({
      type: "IMAGE",
      scaleMode: "FIT",
      imageHash: image.hash,
    });
    container.fills = fills;

    figma.currentPage.selection = [container];
  }
}

figma.showUI(__html__, uiConfig);

figma.ui.onmessage = handleUIMessage;
