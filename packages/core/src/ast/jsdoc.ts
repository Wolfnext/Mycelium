import { Node, type JSDoc, type JSDocTag } from 'ts-morph';

export interface ExpiresTag {
  date: string;
  message?: string;
}

export interface TtlTag {
  days: number;
}

export interface OwnerTag {
  owner: string;
}

/** Expects: @expires YYYY-MM-DD [optional message] */
export function getExpiresTags(node: Node): ExpiresTag[] {
  const tags: ExpiresTag[] = [];
  const jsDocs = getJsDocs(node);

  for (const doc of jsDocs) {
    for (const tag of doc.getTags()) {
      if (tag.getTagName() === 'expires') {
        const comment = getTagComment(tag);
        if (comment) {
          const match = /^(\d{4}-\d{2}-\d{2})(.*)/.exec(comment.trim());
          if (match) {
            tags.push({
              date: match[1],
              message: match[2].trim() || undefined,
            });
          }
        }
      }
    }
  }

  return tags;
}

/** Expects: @ttl N (days) */
export function getTtlTags(node: Node): TtlTag[] {
  const tags: TtlTag[] = [];
  const jsDocs = getJsDocs(node);

  for (const doc of jsDocs) {
    for (const tag of doc.getTags()) {
      if (tag.getTagName() === 'ttl') {
        const comment = getTagComment(tag);
        if (comment) {
          const days = parseInt(comment.trim(), 10);
          if (!isNaN(days) && days > 0) {
            tags.push({ days });
          }
        }
      }
    }
  }

  return tags;
}

/** Expects: @owner team-name */
export function getOwnerTags(node: Node): OwnerTag[] {
  const tags: OwnerTag[] = [];
  const jsDocs = getJsDocs(node);

  for (const doc of jsDocs) {
    for (const tag of doc.getTags()) {
      if (tag.getTagName() === 'owner') {
        const comment = getTagComment(tag);
        if (comment && comment.trim()) {
          tags.push({ owner: comment.trim() });
        }
      }
    }
  }

  return tags;
}

function getJsDocs(node: Node): JSDoc[] {
  if (Node.isJSDocable(node)) {
    return node.getJsDocs();
  }
  return [];
}

function getTagComment(tag: JSDocTag): string | undefined {
  return tag.getCommentText();
}
