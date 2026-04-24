const express = require('express');
const cors = require('cors');
const app = express();

app.use(express.json());
app.use(cors());

// --- UPDATE WITH YOUR ACTUAL DETAILS ---
const USER_ID = "vasavi_mandava_24042026"; 
const EMAIL = "vasavi.mandava@college.edu"; 
const ROLL_NUMBER = "21CS9999"; 

app.post('/bfhl', (req, res) => {
    const { data } = req.body;
    if (!data || !Array.isArray(data)) return res.status(400).json({ is_success: false });

    const invalid_entries = [];
    const duplicate_edges = [];
    const seen_edges = new Set();
    const valid_edges = [];
    const children_map = new Map(); 
    const all_nodes = new Set();

    data.forEach(item => {
        const trimmed = item.trim();
        if (!/^[A-Z]->[A-Z]$/.test(trimmed) || trimmed[0] === trimmed[3]) {
            invalid_entries.push(trimmed);
            return;
        }
        if (seen_edges.has(trimmed)) {
            if (!duplicate_edges.includes(trimmed)) duplicate_edges.push(trimmed);
            return;
        }
        const [p, c] = trimmed.split('->');
        if (children_map.has(c)) return; 

        seen_edges.add(trimmed);
        valid_edges.push({ p, c });
        children_map.set(c, p);
        all_nodes.add(p); all_nodes.add(c);
    });

    const adj = {};
    valid_edges.forEach(e => { (adj[e.p] = adj[e.p] || []).push(e.c); });

    const buildTree = (node, visited = new Set()) => {
        if (visited.has(node)) return { tree: {}, depth: 0, cycle: true };
        visited.add(node);
        const tree = {};
        let maxD = 0;
        let hasCycle = false;
        (adj[node] || []).forEach(c => {
            const res = buildTree(c, new Set(visited));
            if (res.cycle) hasCycle = true;
            tree[c] = res.tree;
            maxD = Math.max(maxD, res.depth);
        });
        return { tree, depth: 1 + maxD, cycle: hasCycle };
    };

    const roots = [...all_nodes].filter(n => !children_map.has(n)).sort();
    const processed = new Set();
    const hierarchies = [];
    let total_cycles = 0;

    roots.forEach(r => {
        const { tree, depth, cycle } = buildTree(r);
        const hierarchyObj = { root: r, tree: { [r]: tree } };
        if (cycle) {
            hierarchyObj.has_cycle = true;
            hierarchyObj.tree = {}; 
            total_cycles++;
        } else {
            hierarchyObj.depth = depth;
        }
        hierarchies.push(hierarchyObj);
        const mark = (n) => { processed.add(n); (adj[n] || []).forEach(mark); };
        mark(r);
    });

    const remaining = [...all_nodes].filter(n => !processed.has(n)).sort();
    while (remaining.length > 0) {
        const root = remaining[0];
        hierarchies.push({ root, tree: {}, has_cycle: true });
        total_cycles++;
        const mark = (n) => {
            if (processed.has(n)) return;
            processed.add(n);
            const idx = remaining.indexOf(n);
            if (idx > -1) remaining.splice(idx, 1);
            (adj[n] || []).forEach(mark);
        };
        mark(root);
    }

    const validTrees = hierarchies.filter(h => !h.has_cycle);
    let largest_root = "";
    if (validTrees.length > 0) {
        validTrees.sort((a, b) => b.depth - a.depth || a.root.localeCompare(b.root));
        largest_root = validTrees[0].root;
    }

    res.json({
        user_id: USER_ID,
        email_id: EMAIL,
        college_roll_number: ROLL_NUMBER,
        hierarchies,
        invalid_entries,
        duplicate_edges,
        summary: {
            total_trees: validTrees.length,
            total_cycles,
            largest_tree_root: largest_root
        }
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));