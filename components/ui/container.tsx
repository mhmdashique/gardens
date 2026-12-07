import type { HTMLAttributes } from "react";

type ContainerProps = HTMLAttributes<HTMLDivElement>;

export function Container({ className = "", ...props }: ContainerProps) {
  return (
    <div
      {...props}
      className={`mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-[48px] ${className}`.trim()}
    />
  );
}
