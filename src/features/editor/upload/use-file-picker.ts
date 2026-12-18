import { useRef, type ChangeEvent } from "react";

export function useFilePicker(onFiles: (files: File[]) => void) {
  const inputRef = useRef<HTMLInputElement>(null);

  const pickFile = (accept: string) => {
    const input = inputRef.current;
    if (!input) return;
    input.accept = accept;
    input.value = "";
    input.click();
  };

  const inputProps = {
    ref: inputRef,
    type: "file" as const,
    multiple: true,
    hidden: true,
    onChange: (event: ChangeEvent<HTMLInputElement>) => onFiles(Array.from(event.target.files ?? [])),
  };

  return { pickFile, inputProps };
}
