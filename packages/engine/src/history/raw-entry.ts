export type BlobFields = {
  readonly oid?: string;
  readonly previousOid?: string;
  readonly mode?: string;
  readonly previousMode?: string;
};

export type RawEntry = {
  readonly status: string;
  readonly blob: BlobFields;
};

const RAW_ENTRY = /^:(\d+) (\d+) ([0-9a-f]+) ([0-9a-f]+) ([A-Z])\d*$/u;
const ZEROS = /^0+$/u;

export const parseRawEntry = (text: string): RawEntry | undefined => {
  const match = RAW_ENTRY.exec(text);
  if (match === null) {
    return undefined;
  }
  const [
    ,
    previousMode = "",
    mode = "",
    previousOid = "",
    oid = "",
    status = "",
  ] = match;
  return {
    status,
    blob: {
      ...(ZEROS.test(oid) ? {} : { oid }),
      ...(ZEROS.test(previousOid) ? {} : { previousOid }),
      ...(ZEROS.test(mode) ? {} : { mode }),
      ...(ZEROS.test(previousMode) ? {} : { previousMode }),
    },
  };
};
