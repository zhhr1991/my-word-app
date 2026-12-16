export type Word = {
  id: number;
  term: string;
  normalized: string;
  definition: string | null;
  translation: string | null;
  example: string | null;
  createdAt: string;
  updatedAt: string;
};
