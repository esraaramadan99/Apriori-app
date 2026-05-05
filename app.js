// ====================================================
//  app.js
//  UI controller — reads input, calls algorithm, shows output
//  No calculations here, that's all in apriori.js
// ====================================================


// When the button is clicked → run everything
document.getElementById('run-btn').addEventListener('click', start);


function start() {

  // ── Read values from the page ─────────────────────────
  const rawText = document.getElementById('dataset-input').value.trim();
  const minSup  = parseFloat(document.getElementById('min-sup').value)  / 100;
  const minConf = parseFloat(document.getElementById('min-conf').value) / 100;

  // Validate input
  if (!rawText) {
    alert('Please enter a dataset first.');
    return;
  }

  // Parse the text into an array of transactions
  // Each line = one transaction, items separated by commas
  const transactions = rawText
    .split('\n')                                  // split by line
    .map(line => line.split(',')                  // split each line by comma
      .map(item => item.trim())                   // trim whitespace
      .filter(item => item.length > 0))           // remove empty items
    .filter(t => t.length > 0);                  // remove empty lines

  if (transactions.length < 2) {
    alert('Please enter at least 2 transactions.');
    return;
  }

  // ── Run the algorithm (defined in apriori.js) ─────────
  const result = runApriori(transactions, minSup, minConf);

  // ── Display the results ───────────────────────────────
  showSteps(result.steps, result.totalTransactions, result.minCount);
  showRules(result.rules);

  // Show the result sections (they start hidden)
  document.getElementById('steps-section').classList.remove('hidden');
  document.getElementById('rules-section').classList.remove('hidden');

  // Scroll down to results
  document.getElementById('steps-section').scrollIntoView({ behavior: 'smooth' });
}


// ====================================================
//  Display: Algorithm Steps (one table per level)
// ====================================================

function showSteps(steps, total, minCount) {
  const container = document.getElementById('steps-output');
  container.innerHTML = '';

  if (steps.length === 0) {
    container.innerHTML = '<p class="empty">No frequent itemsets found.</p>';
    return;
  }

  steps.forEach(step => {

    // Level label
    const block = document.createElement('div');
    block.className = 'step-block';

    const label = document.createElement('div');
    label.className = 'step-label';
    label.textContent =
      `Level ${step.level}  —  Candidates: ${step.counted.length}  →  Frequent: ${step.frequent.length}`;
    block.appendChild(label);

    // Table with all candidates for this level
    const table = document.createElement('table');
    table.className = 'item-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th>Itemset</th>
          <th>Count</th>
          <th>Support</th>
          <th>Status</th>
        </tr>
      </thead>`;

    const tbody = document.createElement('tbody');

    step.counted.forEach(c => {
      const isFrequent = c.count >= minCount;
      const row = document.createElement('tr');
      row.className = isFrequent ? 'frequent' : 'pruned';

      row.innerHTML = `
        <td>{ ${c.key} }</td>
        <td>${c.count} / ${total}</td>
        <td>${c.supportPct}%</td>
        <td>
          <span class="badge ${isFrequent ? 'ok' : 'cut'}">
            ${isFrequent ? '✓ frequent' : '✗ pruned'}
          </span>
        </td>`;

      tbody.appendChild(row);
    });

    table.appendChild(tbody);
    block.appendChild(table);
    container.appendChild(block);
  });
}


// ====================================================
//  Display: Association Rules
// ====================================================

function showRules(rules) {
  const container = document.getElementById('rules-output');
  container.innerHTML = '';

  if (rules.length === 0) {
    container.innerHTML = '<p class="empty">No rules meet the minimum confidence threshold.</p>';
    return;
  }

  rules.forEach(rule => {
    const card = document.createElement('div');
    card.className = 'rule-card';

    card.innerHTML = `
      <div class="rule-expr">
        <span class="ant">{ ${rule.antecedent.join(', ')} }</span>
        <span class="arr"> → </span>
        <span class="cons">{ ${rule.consequent.join(', ')} }</span>
      </div>
      <div class="rule-stats">
        <span>Support <b>${rule.supportPct}%</b></span>
        <span>Confidence <b>${rule.confidencePct}%</b></span>
      </div>`;

    container.appendChild(card);
  });
}