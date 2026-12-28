/**
 * Incrementally merge incoming WebSocket stack sample deltas into an existing
 * d3-flame-graph JSON tree without discarding existing nodes.
 */
export function mergeSamplesIntoTree(existingTree, incomingSamples = []) {
  const root = existingTree
    ? structuredClone(existingTree)
    : { name: "root", value: 0, children: [] };

  const newlyObserved = new Set();
  const knownBefore = new Set();

  function collectNames(node) {
    if (!node) return;
    if (node.name && node.name !== "root") knownBefore.add(node.name);
    (node.children || []).forEach(collectNames);
  }
  collectNames(root);

  for (const sample of incomingSamples) {
    const stack = Array.isArray(sample.stack) ? sample.stack : [];
    const weight = Number(sample.weight) > 0 ? Number(sample.weight) : 1;
    if (stack.length === 0) continue;

    root.value = (root.value || 0) + weight;
    let current = root;
    for (const rawName of stack) {
      const frameName = String(rawName || "").trim();
      if (!frameName) continue;
      if (!current.children) current.children = [];

      let child = current.children.find((c) => c.name === frameName);
      if (!child) {
        const stackType = frameName.startsWith("[async]")
          ? "async"
          : frameName.startsWith("[thread]")
            ? "thread"
            : "frame";
        child = {
          name: frameName,
          value: 0,
          stackType,
          children: [],
        };
        current.children.push(child);
        if (!knownBefore.has(frameName)) {
          newlyObserved.add(frameName);
          knownBefore.add(frameName);
        }
      }
      child.value = (child.value || 0) + weight;
      current = child;
    }
  }

  return {
    tree: root,
    newlyObserved: Array.from(newlyObserved),
  };
}
