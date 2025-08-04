// This file holds the main code for plugins. Code in this file has access to
// the *figma document* via the figma global object.
// You can access browser APIs in the <script> tag inside "ui.html" which has a
// full browser environment (See https://www.figma.com/plugin-docs/how-plugins-run).

// Runs this code if the plugin is run in Figma
if (figma.editorType === "figma") {
  figma.showUI(__html__, { themeColors: true, height: 320, width: 420 });

  figma.ui.onmessage = (message) => {
    if (message == "convert-colors") {
      console.log("Converting colors");

      for (const node of figma.currentPage.selection) {
        if ("fills" in node && typeof node.fills == "object") {
          const fills = JSON.parse(JSON.stringify(node.fills));

          const convertedFills = fills.map((fill: Paint) => {
            if ("color" in fill) {
              let { r, g, b } = fill.color;

              r = Math.round(r * 255);
              r = Math.round((r / 255) * 31);
              r = r / 31;
              g = Math.round(g * 255);
              g = Math.round((g / 255) * 31);
              g = g / 31;
              b = Math.round(b * 255);
              b = Math.round((b / 255) * 31);
              b = b / 31;

              return {
                ...fill,
                color: { r, g, b },
              };
            } else if ("gradient" in fill) {
              console.log("Converting gradient");
            }
          });

          node.fills = convertedFills;
          console.log("Converted fills");
        }
        if ("strokes" in node && typeof node.strokes == "object") {
          const strokes = JSON.parse(JSON.stringify(node.strokes));

          const convertedFills = strokes.map((stroke: Paint) => {
            if (!("color" in stroke)) return;

            let { r, g, b } = stroke.color;

            r = Math.round(r * 255);
            r = Math.round((r / 255) * 31);
            r = r / 31;
            g = Math.round(g * 255);
            g = Math.round((g / 255) * 31);
            g = g / 31;
            b = Math.round(b * 255);
            b = Math.round((b / 255) * 31);
            b = b / 31;

            return {
              ...stroke,
              color: { r, g, b },
            };
          });

          node.strokes = convertedFills;
          console.log("Converted strokes");
        }
        console.log("Converted colors");
      }
    } else if (message == "convert-as-image") {
      console.log("Converting as an image");
    }
  };

  // for (const node of figma.currentPage.selection) {

  // }
}

// Runs this code if the plugin is run in FigJam
if (figma.editorType === "figjam") {
  // This plugin creates shapes and connectors on the screen.
  const numberOfShapes = 5;

  const nodes: SceneNode[] = [];
  for (let i = 0; i < numberOfShapes; i++) {
    const shape = figma.createShapeWithText();
    // You can set shapeType to one of: 'SQUARE' | 'ELLIPSE' | 'ROUNDED_RECTANGLE' | 'DIAMOND' | 'TRIANGLE_UP' | 'TRIANGLE_DOWN' | 'PARALLELOGRAM_RIGHT' | 'PARALLELOGRAM_LEFT'
    shape.shapeType = "ROUNDED_RECTANGLE";
    shape.x = i * (shape.width + 200);
    shape.fills = [{ type: "SOLID", color: { r: 1, g: 0.5, b: 0 } }];
    figma.currentPage.appendChild(shape);
    nodes.push(shape);
  }

  for (let i = 0; i < numberOfShapes - 1; i++) {
    const connector = figma.createConnector();
    connector.strokeWeight = 8;

    connector.connectorStart = {
      endpointNodeId: nodes[i].id,
      magnet: "AUTO",
    };

    connector.connectorEnd = {
      endpointNodeId: nodes[i + 1].id,
      magnet: "AUTO",
    };
  }

  figma.currentPage.selection = nodes;
  figma.viewport.scrollAndZoomIntoView(nodes);

  // Make sure to close the plugin when you're done. Otherwise the plugin will
  // keep running, which shows the cancel button at the bottom of the screen.
  figma.closePlugin();
}

// Runs this code if the plugin is run in Slides
if (figma.editorType === "slides") {
  // This plugin creates slides and puts the user in grid view.
  const numberOfSlides = 5;

  const nodes: SlideNode[] = [];
  for (let i = 0; i < numberOfSlides; i++) {
    const slide = figma.createSlide();
    nodes.push(slide);
  }

  figma.viewport.slidesView = "grid";
  figma.currentPage.selection = nodes;

  // Make sure to close the plugin when you're done. Otherwise the plugin will
  // keep running, which shows the cancel button at the bottom of the screen.
  figma.closePlugin();
}
