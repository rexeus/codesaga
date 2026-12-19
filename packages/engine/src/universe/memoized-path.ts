export const memoizedByPath = (
  predicate: (path: string) => boolean,
): ((path: string) => boolean) => {
  const answers = new Map<string, boolean>();
  return (path) => {
    const known = answers.get(path);
    if (known !== undefined) {
      return known;
    }
    const answer = predicate(path);
    answers.set(path, answer);
    return answer;
  };
};
