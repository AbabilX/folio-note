import type { JSONContent } from "@tiptap/react";
import { AlignmentType, Document, HeadingLevel, LevelFormat, Packer, Paragraph, type ILevelsOptions } from "docx";
import { blockToDocx } from "./block-mapping";
import { BODY_FONT, LANGUAGE } from "./docx-fonts";
import type { BlockContext, DocxImages } from "./docx-types";
import { BULLET_LIST, ORDERED_LIST } from "./list-blocks";

const BULLETS = ["•", "◦", "▪"];
const NUMBER_FORMATS = [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN];
const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function listLevel(level: number, format: ILevelsOptions["format"], text: string): ILevelsOptions {
  const indent = { left: 720 * (level + 1), hanging: 360 };
  return { level, format, text, alignment: AlignmentType.LEFT, style: { paragraph: { indent } } };
}

const NUMBERING = {
  config: [
    { reference: BULLET_LIST, levels: LEVELS.map((level) => listLevel(level, LevelFormat.BULLET, BULLETS[level % 3])) },
    { reference: ORDERED_LIST, levels: LEVELS.map((level) => listLevel(level, NUMBER_FORMATS[level % 3], `%${level + 1}.`)) },
  ],
};

function pageBlocks(page: JSONContent, images: DocxImages) {
  let listNumber = 0;
  const context: BlockContext = {
    images, level: 0, quoted: false,
    nextListNumber: () => ++listNumber,
    renderBlock: blockToDocx,
  };
  return (page.content ?? []).flatMap((node) => blockToDocx(node, context));
}

export async function buildDocx(page: JSONContent, title: string, images: DocxImages): Promise<Uint8Array> {
  const cleanTitle = title.trim();
  const heading = cleanTitle ? [new Paragraph({ heading: HeadingLevel.TITLE, text: cleanTitle })] : [];
  const document = new Document({
    title: cleanTitle || undefined,
    styles: { default: { document: { run: { font: BODY_FONT, size: 22, language: LANGUAGE } } } },
    numbering: NUMBERING,
    sections: [{ children: [...heading, ...pageBlocks(page, images)] }],
  });
  const buffer = await Packer.toArrayBuffer(document);
  return new Uint8Array(buffer);
}
