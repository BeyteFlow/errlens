import { StringDecoder } from "node:string_decoder";

export function createStderrCollector() {
  const decoder = new StringDecoder("utf8");
  let output = "";

  return {
    write(chunk: Buffer): void {
      output += decoder.write(chunk);
    },
    end(): string {
      output += decoder.end();
      return output;
    },
  };
}
