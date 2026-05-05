
function runApriori(transactions, minSupRatio, minConfRatio) {

  const totalTransactions = transactions.length;


  const minCount = Math.ceil(minSupRatio * totalTransactions);

  const steps = [];        // store results of each level to display later
  const allFrequent = {};  // store all frequent itemsets and their counts

  // ── Start with individual items (Level 1) ────────────
  let candidates = getUniqueItems(transactions);
  let level = 1;

  // Keep going until no new candidates can be generated
  while (candidates.length > 0) {

    // Count how many transactions contain each candidate
    const counted = countSupport(candidates, transactions);

    // Split into: frequent (count >= minCount) and pruned (count < minCount)
    const frequent = counted.filter(c => c.count >= minCount);
    const pruned   = counted.filter(c => c.count <  minCount);

    // Save this level's results for the UI
    steps.push({ level, counted, frequent, pruned });

    // Save frequent itemsets to the global dictionary
    frequent.forEach(f => {
      allFrequent[f.key] = f.count;
    });

    // Stop if nothing is frequent at this level
    if (frequent.length === 0) break;

    // Generate next level candidates from current frequent sets
    candidates = makeNextCandidates(frequent.map(f => f.items));
    level++;
  }

  // ── Generate Association Rules from all frequent itemsets ──
  const rules = makeRules(allFrequent, totalTransactions, minConfRatio);

  return { steps, rules, totalTransactions, minCount };
}


// ── 1. Collect all unique items from the dataset ─────
function getUniqueItems(transactions) {
  const seen = new Set();
  transactions.forEach(t => {
    t.forEach(item => seen.add(item.trim()));
  });
  // Return each item wrapped in an array (to match the format of larger itemsets)
  return [...seen].sort().map(item => [item]);
}


// ── 2. Count how many transactions contain each candidate ──
function countSupport(candidates, transactions) {
  return candidates.map(items => {

    // Count transactions that contain ALL items in this candidate
    const count = transactions.filter(t => {
      const tClean = t.map(x => x.trim());
      return items.every(item => tClean.includes(item));
    }).length;

    return {
      items,                                                        // the items as an array
      key: items.join(', '),                                        // display text e.g. "Cola, Diaper"
      count,                                                        // how many transactions contain it
      supportPct: (count / transactions.length * 100).toFixed(1)   // support as %
    };
  });
}

function makeNextCandidates(frequentSets) {
  const result = [];

  for (let i = 0; i < frequentSets.length; i++) {
    for (let j = i + 1; j < frequentSets.length; j++) {

      const a = frequentSets[i];
      const b = frequentSets[j];

      // Prefix = everything except the last item
      const prefixA = a.slice(0, -1).join(',');
      const prefixB = b.slice(0, -1).join(',');

      // Only merge if prefixes match
      if (prefixA !== prefixB) continue;

      // Merge: take all of a, add the last item of b
      const merged = [...a, b[b.length - 1]];

      // Pruning: every subset of merged must already be frequent
      if (allSubsetsExist(merged, frequentSets)) {
        result.push(merged);
      }
    }
  }

  return result;
}


// ── 4. Check that every (k-1)-subset exists in the frequent list ──
// This is the Apriori pruning step
function allSubsetsExist(itemset, frequentSets) {
  const freqKeys = new Set(frequentSets.map(s => s.join(',')));

  for (let i = 0; i < itemset.length; i++) {
    // Remove one item at a time and check if the rest is in frequent
    const subset = itemset.filter((_, idx) => idx !== i);
    if (!freqKeys.has(subset.join(','))) return false;
  }
  return true;
}


// ── 5. Generate Association Rules from all frequent itemsets ──
function makeRules(allFrequent, total, minConfRatio) {
  const rules = [];

  // For each frequent itemset with 2+ items
  Object.entries(allFrequent).forEach(([key, count]) => {
    const items = key.split(', ');
    if (items.length < 2) return;

    // Try every possible split: A → B
    const subsets = getProperSubsets(items);

    subsets.forEach(antecedent => {
      const consequent = items.filter(i => !antecedent.includes(i));
      if (consequent.length === 0) return;

      const antCount = allFrequent[antecedent.join(', ')];
      if (!antCount) return;

      // Confidence = support(A ∪ B) / support(A)
      const confidence = count / antCount;

      if (confidence >= minConfRatio) {
        rules.push({
          antecedent,
          consequent,
          supportPct:    +(count / total * 100).toFixed(1),
          confidencePct: +(confidence * 100).toFixed(1)
        });
      }
    });
  });

  return rules.sort((a, b) => b.confidencePct - a.confidencePct);
}


function getProperSubsets(arr) {
  const result = [];
  for (let mask = 1; mask < Math.pow(2, arr.length) - 1; mask++) {
    const subset = arr.filter((_, i) => mask & (1 << i)).sort();
    result.push(subset);
  }
  return result;
}