import { renderModel } from "@rdd-toolkit/presentation/preview";
import type { RenderModel } from "@rdd-toolkit/presentation/preview";

// Story v2.4/005, plan §5: the one place of Studio's page that makes the render model of a document, so that Preview, the heading anchors and the link checks
// read the same model. Studio supplies images, so it always asks for them in the model.

export const renderDocument = (text: string): RenderModel => renderModel(text, { images: true });
