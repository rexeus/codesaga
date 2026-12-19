export const directoryOf = (path: string): string =>
  path.slice(0, Math.max(0, path.lastIndexOf("/")));

export const joinPosix = (base: string, relative: string): string => {
  const segments: Array<string> = [];
  for (const segment of `${base}/${relative}`.split("/")) {
    if (segment === ".." && segments.length > 0 && segments.at(-1) !== "..") {
      segments.pop();
    } else if (segment !== "." && segment !== "") {
      segments.push(segment);
    }
  }
  return segments.join("/");
};

export const depthOf = (directory: string): number =>
  directory === "" ? 0 : directory.split("/").length;
