import {
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  CornerUpLeft,
  CornerUpRight,
  RotateCcw,
  Flag,
  CircleDot,
} from "lucide-react";
import { JSX } from "react";

export default function InstructionIcon({
  sign,
}: {
  sign: number;
}): JSX.Element {
  return (
    <>
      {sign === -3 ? (
        <RotateCcw size={24} />
      ) : sign === -2 ? (
        <CornerUpLeft size={24} />
      ) : sign === -1 ? (
        <ArrowUpLeft size={24} />
      ) : sign === 0 ? (
        <ArrowUp size={24} />
      ) : sign === 1 ? (
        <ArrowUpRight size={24} />
      ) : sign === 2 ? (
        <CornerUpRight size={24} />
      ) : sign === 3 ? (
        <CornerUpRight size={24} />
      ) : sign === 4 ? (
        <Flag size={24} />
      ) : sign === 6 ? (
        <CircleDot size={24} />
      ) : (
        <ArrowUp size={24} />
      )}
    </>
  );
}
