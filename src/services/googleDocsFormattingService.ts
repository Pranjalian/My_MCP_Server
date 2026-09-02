import { docs_v1 } from 'googleapis';
import {
  ContentBlock,
  HeadingBlock,
  ParagraphBlock,
  BulletListBlock,
  NumberedListBlock
} from '../models/docs.models.js';

export class GoogleDocsFormattingService {
  convertToRequests(
    content: ContentBlock[],
    startIndex: number
  ): docs_v1.Schema$Request[] {
    const requests: docs_v1.Schema$Request[] = [];
    let currentIndex = startIndex;

    for (const block of content) {
      switch (block.type) {
        case 'heading':
          requests.push(...this.createHeadingRequests(block, currentIndex));
          currentIndex += block.text.length + 1; // +1 for newline
          break;
        case 'paragraph':
          requests.push(...this.createParagraphRequests(block, currentIndex));
          currentIndex += block.text.length + 1;
          break;
        case 'bulletList':
          requests.push(...this.createBulletListRequests(block, currentIndex));
          currentIndex += this.calculateListLength(block.items);
          break;
        case 'numberedList':
          requests.push(...this.createNumberedListRequests(block, currentIndex));
          currentIndex += this.calculateListLength(block.items);
          break;
      }
    }
    return requests;
  }

  private createHeadingRequests(block: HeadingBlock, index: number): docs_v1.Schema$Request[] {
    const textLength = block.text.length + 1;
    return [
      {
        insertText: {
          location: { index },
          text: block.text + '\n'
        }
      },
      {
        updateParagraphStyle: {
          range: {
            startIndex: index,
            endIndex: index + textLength
          },
          paragraphStyle: {
            namedStyleType: `HEADING_${block.level}`
          },
          fields: 'namedStyleType'
        }
      }
    ];
  }

  private createParagraphRequests(block: ParagraphBlock, index: number): docs_v1.Schema$Request[] {
    const requests: docs_v1.Schema$Request[] = [];
    const textLength = block.text.length + 1;

    // 1. InsertTextRequest
    requests.push({
      insertText: {
        location: { index },
        text: block.text + '\n'
      }
    });

    // 2. UpdateParagraphStyleRequest
    if (block.paragraphStyle) {
      requests.push({
        updateParagraphStyle: {
          range: {
            startIndex: index,
            endIndex: index + textLength
          },
          paragraphStyle: {
            alignment: block.paragraphStyle.alignment
          },
          fields: 'alignment'
        }
      });
    }

    // 3. UpdateTextStyleRequest
    if (block.textStyle) {
      const textStyleFieldNames: string[] = [];
      const textStyle: docs_v1.Schema$TextStyle = {};

      if (block.textStyle.bold !== undefined) {
        textStyle.bold = block.textStyle.bold;
        textStyleFieldNames.push('bold');
      }
      if (block.textStyle.italic !== undefined) {
        textStyle.italic = block.textStyle.italic;
        textStyleFieldNames.push('italic');
      }
      if (block.textStyle.underline !== undefined) {
        textStyle.underline = block.textStyle.underline;
        textStyleFieldNames.push('underline');
      }
      if (block.textStyle.fontSize !== undefined) {
        textStyle.fontSize = {
          magnitude: block.textStyle.fontSize,
          unit: 'PT'
        };
        textStyleFieldNames.push('fontSize');
      }

      if (textStyleFieldNames.length > 0) {
        requests.push({
          updateTextStyle: {
            range: {
              startIndex: index,
              // don't style the newline character, so just block.text.length
              endIndex: index + block.text.length 
            },
            textStyle: textStyle,
            fields: textStyleFieldNames.join(',')
          }
        });
      }
    }

    return requests;
  }

  private createBulletListRequests(block: BulletListBlock, index: number): docs_v1.Schema$Request[] {
    const requests: docs_v1.Schema$Request[] = [];
    let currentIndex = index;
    const textLength = this.calculateListLength(block.items);

    // 1. Insert text for all items
    for (const item of block.items) {
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: item + '\n'
        }
      });
      currentIndex += item.length + 1;
    }

    // 2. Create bullet list
    requests.push({
      createParagraphBullets: {
        range: {
          startIndex: index,
          endIndex: index + textLength
        },
        bulletPreset: 'BULLET_DISC_CIRCLE_SQUARE'
      }
    });

    return requests;
  }

  private createNumberedListRequests(block: NumberedListBlock, index: number): docs_v1.Schema$Request[] {
    const requests: docs_v1.Schema$Request[] = [];
    let currentIndex = index;
    const textLength = this.calculateListLength(block.items);

    // 1. Insert text for all items
    for (const item of block.items) {
      requests.push({
        insertText: {
          location: { index: currentIndex },
          text: item + '\n'
        }
      });
      currentIndex += item.length + 1;
    }

    // 2. Create numbered list
    requests.push({
      createParagraphBullets: {
        range: {
          startIndex: index,
          endIndex: index + textLength
        },
        bulletPreset: 'NUMBERED_DECIMAL_ALPHA_ROMAN'
      }
    });

    return requests;
  }

  private calculateListLength(items: string[]): number {
    return items.reduce((acc, item) => acc + item.length + 1, 0);
  }

  static calculateEndOfDocumentIndex(document: docs_v1.Schema$Document): number {
    if (!document.body || !document.body.content) {
      return 1;
    }

    const content = document.body.content;
    const lastElement = content[content.length - 1];
    
    // Subtract 1 because Google Docs endIndex is exclusive and includes
    // the trailing newline that cannot be written before
    if (lastElement && lastElement.endIndex) {
      return lastElement.endIndex - 1;
    }

    return 1;
  }
}
