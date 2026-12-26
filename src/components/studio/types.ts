export interface Piece {
  id: string;
  name: string;
  kind: string;
  color: string;
  anchored: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
 script?: string;
}

export type Tool = "Selecionar" | "Mover" | "Girar" | "Escalar";
