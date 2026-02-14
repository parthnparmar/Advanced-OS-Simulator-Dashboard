

// Theme Toggle
let isDark = false;
document.getElementById('themeToggle')?.addEventListener('click', () => {
    isDark = !isDark;
    if (isDark) {
        document.body.style.background = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
        document.getElementById('themeToggle').textContent = '☀️ Light Mode';
    } else {
        document.body.style.background = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        document.getElementById('themeToggle').textContent = '🌙 Dark Mode';
    }
});

// Login Modal
let isLoggedIn = false;

document.getElementById('loginForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const user = document.getElementById('username').value;
    if (user) {
        isLoggedIn = true;
        document.getElementById('loginScreen').classList.remove('show');
        document.getElementById('userName').textContent = user;
        setTimeout(() => {
            const w = window.open('', '', 'width=800,height=600');
            w.document.write(`<html><head><title>${document.getElementById('moduleTitle').textContent}</title><style>body{font-family:Arial;padding:20px;background:#fff;color:#000}h1{color:#667eea}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{padding:10px;border:1px solid #ddd;text-align:left}th{background:#667eea;color:white}.gantt-bar{display:inline-block;padding:10px;background:#667eea;color:white;margin:2px}</style></head><body><h1>${document.getElementById('moduleTitle').textContent}</h1>${document.querySelector('.module.active .results').innerHTML}</body></html>`);
            w.document.close();
            w.print();
        }, 300);
    }
});

document.getElementById('logoutBtn')?.addEventListener('click', e => {
    e.preventDefault();
    isLoggedIn = false;
    document.getElementById('userName').textContent = 'Guest';
});

// PDF Export
document.getElementById('exportPDF')?.addEventListener('click', () => {
    if (!isLoggedIn) {
        document.getElementById('loginScreen').classList.add('show');
    } else {
        const w = window.open('', '', 'width=800,height=600');
        w.document.write(`<html><head><title>${document.getElementById('moduleTitle').textContent}</title><style>body{font-family:Arial;padding:20px;background:#fff;color:#000}h1{color:#667eea}table{width:100%;border-collapse:collapse;margin:20px 0}th,td{padding:10px;border:1px solid #ddd;text-align:left}th{background:#667eea;color:white}.gantt-bar{display:inline-block;padding:10px;background:#667eea;color:white;margin:2px}</style></head><body><h1>${document.getElementById('moduleTitle').textContent}</h1>${document.querySelector('.module.active .results').innerHTML}</body></html>`);
        w.document.close();
        w.print();
    }
});

// Navigation
document.querySelectorAll('.sidebar nav a').forEach(link => {
    link.addEventListener('click', e => {
        e.preventDefault();
        const mod = link.dataset.module;
        document.querySelectorAll('.sidebar nav a').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        document.querySelectorAll('.module').forEach(m => m.classList.remove('active'));
        document.getElementById(`${mod}-module`).classList.add('active');
        const titles = {cpu:'CPU Scheduling',memory:'Memory Management',page:'Page Replacement',disk:'Disk Scheduling'};
        document.getElementById('moduleTitle').textContent = titles[mod];
    });
});

// CPU Algorithms
const CPU = {
    fcfs(p) {
        p.sort((a,b) => a.arrival - b.arrival);
        let t = 0, g = [], r = [];
        p.forEach(x => {
            if (t < x.arrival) t = x.arrival;
            const s = t;
            t += x.burst;
            g.push({pid:x.pid, start:s, end:t});
            r.push({pid:x.pid, waiting:s-x.arrival, turnaround:t-x.arrival, response:s-x.arrival});
        });
        return {gantt:g, results:r};
    },
    sjf_non_preemptive(p) {
        let t = 0, g = [], r = [], rem = [...p];
        while (rem.length) {
            let av = rem.filter(x => x.arrival <= t);
            if (!av.length) { t = Math.min(...rem.map(x => x.arrival)); continue; }
            const x = av.reduce((m,x) => x.burst < m.burst ? x : m);
            const s = t;
            t += x.burst;
            g.push({pid:x.pid, start:s, end:t});
            r.push({pid:x.pid, waiting:s-x.arrival, turnaround:t-x.arrival, response:s-x.arrival});
            rem = rem.filter(y => y !== x);
        }
        return {gantt:g, results:r};
    },
    sjf_preemptive(p) {
        let t = 0, g = [], res = {}, rem = {};
        p.forEach(x => { rem[x.pid] = x.burst; res[x.pid] = {waiting:0, turnaround:0, response:-1, arrival:x.arrival, burst:x.burst}; });
        let last = null;
        while (Object.keys(rem).length) {
            const av = p.filter(x => x.arrival <= t && rem[x.pid] > 0);
            if (!av.length) { t++; continue; }
            const x = av.reduce((m,x) => rem[x.pid] < rem[m.pid] ? x : m);
            if (res[x.pid].response === -1) res[x.pid].response = t - x.arrival;
            if (last !== x.pid) {
                if (g.length && g[g.length-1].pid === last) g[g.length-1].end = t;
                g.push({pid:x.pid, start:t, end:t+1});
                last = x.pid;
            }
            t++;
            rem[x.pid]--;
            if (rem[x.pid] === 0) {
                g[g.length-1].end = t;
                res[x.pid].turnaround = t - x.arrival;
                res[x.pid].waiting = res[x.pid].turnaround - res[x.pid].burst;
                delete rem[x.pid];
            }
        }
        return {gantt:g, results:Object.entries(res).map(([pid,d]) => ({pid,...d}))};
    },
    round_robin(p, q) {
        let t = 0, g = [], res = {}, rem = {}, queue = [];
        p.forEach(x => { rem[x.pid] = x.burst; res[x.pid] = {waiting:0, turnaround:0, response:-1, arrival:x.arrival, burst:x.burst}; });
        const s = [...p].sort((a,b) => a.arrival - b.arrival);
        let i = 0;
        while (Object.keys(rem).length || queue.length) {
            while (i < s.length && s[i].arrival <= t) queue.push(s[i++].pid);
            if (!queue.length) { t = s[i]?.arrival || t; continue; }
            const pid = queue.shift();
            if (res[pid].response === -1) res[pid].response = t - res[pid].arrival;
            const e = Math.min(q, rem[pid]);
            g.push({pid, start:t, end:t+e});
            t += e;
            rem[pid] -= e;
            while (i < s.length && s[i].arrival <= t) queue.push(s[i++].pid);
            if (rem[pid] > 0) queue.push(pid);
            else {
                res[pid].turnaround = t - res[pid].arrival;
                res[pid].waiting = res[pid].turnaround - res[pid].burst;
                delete rem[pid];
            }
        }
        return {gantt:g, results:Object.entries(res).map(([pid,d]) => ({pid,...d}))};
    },
    priority(p) {
        let t = 0, g = [], r = [], rem = [...p];
        while (rem.length) {
            let av = rem.filter(x => x.arrival <= t);
            if (!av.length) { t = Math.min(...rem.map(x => x.arrival)); continue; }
            const x = av.reduce((m,x) => x.priority < m.priority ? x : m);
            const s = t;
            t += x.burst;
            g.push({pid:x.pid, start:s, end:t});
            r.push({pid:x.pid, waiting:s-x.arrival, turnaround:t-x.arrival, response:s-x.arrival});
            rem = rem.filter(y => y !== x);
        }
        return {gantt:g, results:r};
    }
};

// Memory Algorithms
const MEM = {
    first_fit(b, p) {
        const a = [], bl = b.map(x => ({...x}));
        p.forEach(x => {
            let ok = false;
            for (let i = 0; i < bl.length; i++) {
                if (bl[i].size >= x.size && bl[i].free) {
                    a.push({pid:x.pid, size:x.size, block:i, start:bl[i].start});
                    bl[i].free = false;
                    bl[i].allocated = x.size;
                    ok = true;
                    break;
                }
            }
            if (!ok) a.push({pid:x.pid, size:x.size, block:-1, start:-1});
        });
        const f = bl.filter(x => !x.free).reduce((s,x) => s + (x.size - (x.allocated || 0)), 0);
        return {allocation:a, blocks:bl, fragmentation:f};
    },
    best_fit(b, p) {
        const a = [], bl = b.map(x => ({...x}));
        p.forEach(x => {
            const su = bl.map((y,i) => ({b:y,i})).filter(({b}) => b.size >= x.size && b.free);
            if (su.length) {
                const {b,i} = su.reduce((m,c) => c.b.size < m.b.size ? c : m);
                a.push({pid:x.pid, size:x.size, block:i, start:b.start});
                bl[i].free = false;
                bl[i].allocated = x.size;
            } else a.push({pid:x.pid, size:x.size, block:-1, start:-1});
        });
        const f = bl.filter(x => !x.free).reduce((s,x) => s + (x.size - (x.allocated || 0)), 0);
        return {allocation:a, blocks:bl, fragmentation:f};
    },
    worst_fit(b, p) {
        const a = [], bl = b.map(x => ({...x}));
        p.forEach(x => {
            const su = bl.map((y,i) => ({b:y,i})).filter(({b}) => b.size >= x.size && b.free);
            if (su.length) {
                const {b,i} = su.reduce((m,c) => c.b.size > m.b.size ? c : m);
                a.push({pid:x.pid, size:x.size, block:i, start:b.start});
                bl[i].free = false;
                bl[i].allocated = x.size;
            } else a.push({pid:x.pid, size:x.size, block:-1, start:-1});
        });
        const f = bl.filter(x => !x.free).reduce((s,x) => s + (x.size - (x.allocated || 0)), 0);
        return {allocation:a, blocks:bl, fragmentation:f};
    }
};

// Page Algorithms
const PAGE = {
    fifo(pg, f) {
        let m = [], fa = 0, h = 0, s = [];
        pg.forEach(p => {
            if (m.includes(p)) { h++; s.push({page:p, memory:[...m], hit:true}); }
            else {
                fa++;
                if (m.length < f) m.push(p);
                else { m.shift(); m.push(p); }
                s.push({page:p, memory:[...m], hit:false});
            }
        });
        return {steps:s, faults:fa, hits:h};
    },
    lru(pg, f) {
        let m = [], fa = 0, h = 0, s = [], r = [];
        pg.forEach(p => {
            if (m.includes(p)) {
                h++;
                r = r.filter(x => x !== p);
                r.push(p);
                s.push({page:p, memory:[...m], hit:true});
            } else {
                fa++;
                if (m.length < f) { m.push(p); r.push(p); }
                else {
                    const l = r.shift();
                    m[m.indexOf(l)] = p;
                    r.push(p);
                }
                s.push({page:p, memory:[...m], hit:false});
            }
        });
        return {steps:s, faults:fa, hits:h};
    },
    optimal(pg, f) {
        let m = [], fa = 0, h = 0, s = [];
        pg.forEach((p, i) => {
            if (m.includes(p)) { h++; s.push({page:p, memory:[...m], hit:true}); }
            else {
                fa++;
                if (m.length < f) m.push(p);
                else {
                    const fu = {};
                    m.forEach(x => fu[x] = Infinity);
                    for (let j = i + 1; j < pg.length; j++) {
                        if (pg[j] in fu && fu[pg[j]] === Infinity) fu[pg[j]] = j;
                    }
                    const rep = Object.entries(fu).reduce((mx,[x,idx]) => idx > mx[1] ? [x,idx] : mx, ['', -1])[0];
                    m[m.indexOf(rep)] = p;
                }
                s.push({page:p, memory:[...m], hit:false});
            }
        });
        return {steps:s, faults:fa, hits:h};
    }
};

// Disk Algorithms
const DISK = {
    sstf(req, h) {
        const seq = [h], rem = [...req];
        let cur = h, st = 0;
        while (rem.length) {
            const n = rem.reduce((m,r) => Math.abs(r - cur) < Math.abs(m - cur) ? r : m);
            st += Math.abs(n - cur);
            cur = n;
            seq.push(cur);
            rem.splice(rem.indexOf(n), 1);
        }
        return {sequence:seq, seekTime:st};
    },
    scan(req, h, ds) {
        const seq = [h];
        const l = req.filter(r => r < h).sort((a,b) => b - a);
        const ri = req.filter(r => r >= h).sort((a,b) => a - b);
        let st = 0;
        ri.forEach(r => { st += Math.abs(r - seq[seq.length-1]); seq.push(r); });
        if (ri.length) { st += Math.abs((ds-1) - seq[seq.length-1]); seq.push(ds-1); }
        l.forEach(r => { st += Math.abs(r - seq[seq.length-1]); seq.push(r); });
        return {sequence:seq, seekTime:st};
    },
    cscan(req, h, ds) {
        const seq = [h];
        const l = req.filter(r => r < h).sort((a,b) => a - b);
        const ri = req.filter(r => r >= h).sort((a,b) => a - b);
        let st = 0;
        ri.forEach(r => { st += Math.abs(r - seq[seq.length-1]); seq.push(r); });
        if (ri.length) {
            st += Math.abs((ds-1) - seq[seq.length-1]);
            seq.push(ds-1);
            st += ds - 1;
            seq.push(0);
        }
        l.forEach(r => { st += Math.abs(r - seq[seq.length-1]); seq.push(r); });
        return {sequence:seq, seekTime:st};
    }
};

// CPU UI
let pc = 1;
document.getElementById('addProcess')?.addEventListener('click', () => {
    pc++;
    const d = document.createElement('div');
    d.className = 'process-input';
    d.innerHTML = `<input type="text" placeholder="PID" value="P${pc}"><input type="number" placeholder="Arrival" value="0" min="0"><input type="number" placeholder="Burst" value="1" min="1"><input type="number" placeholder="Priority" value="1" min="1">`;
    document.getElementById('processInputs').appendChild(d);
});

document.getElementById('runCPU')?.addEventListener('click', () => {
    const a = document.getElementById('cpuAlgo').value;
    const q = parseInt(document.getElementById('quantum').value) || 2;
    const p = [];
    document.querySelectorAll('.process-input').forEach(inp => {
        const f = inp.querySelectorAll('input');
        p.push({pid:f[0].value, arrival:parseInt(f[1].value), burst:parseInt(f[2].value), priority:parseInt(f[3].value)});
    });
    const d = CPU[a](p, q);
    let h = '<h3>Gantt Chart</h3><div class="gantt-chart">';
    d.gantt.forEach(g => h += `<div class="gantt-bar">${g.pid}</div>`);
    h += '</div><div class="gantt-timeline">';
    d.gantt.forEach(g => h += `<div class="gantt-time">${g.start}</div>`);
    h += `<div class="gantt-time">${d.gantt[d.gantt.length-1].end}</div></div>`;
    h += '<h3>Results</h3><table class="results-table"><tr><th>PID</th><th>Waiting</th><th>Turnaround</th><th>Response</th></tr>';
    let tw = 0, tt = 0, tr = 0;
    d.results.forEach(r => {
        h += `<tr><td>${r.pid}</td><td>${r.waiting}</td><td>${r.turnaround}</td><td>${r.response}</td></tr>`;
        tw += r.waiting; tt += r.turnaround; tr += r.response;
    });
    h += '</table>';
    const n = d.results.length;
    h += `<div class="stats"><div class="stat-card"><h3>${(tw/n).toFixed(2)}</h3><p>Avg Waiting</p></div><div class="stat-card"><h3>${(tt/n).toFixed(2)}</h3><p>Avg Turnaround</p></div><div class="stat-card"><h3>${(tr/n).toFixed(2)}</h3><p>Avg Response</p></div></div>`;
    document.getElementById('cpuResults').innerHTML = h;
});

// Memory UI
let bc = 1, mpc = 1;
document.getElementById('addBlock')?.addEventListener('click', () => {
    bc++;
    const d = document.createElement('div');
    d.className = 'block-input';
    d.innerHTML = `<input type="number" placeholder="Block Size" value="100" min="1">`;
    document.getElementById('blockInputs').appendChild(d);
});

document.getElementById('addMemProcess')?.addEventListener('click', () => {
    mpc++;
    const d = document.createElement('div');
    d.className = 'mem-process-input';
    d.innerHTML = `<input type="text" placeholder="PID" value="P${mpc}"><input type="number" placeholder="Size" value="50" min="1">`;
    document.getElementById('memProcessInputs').appendChild(d);
});

document.getElementById('runMemory')?.addEventListener('click', () => {
    const a = document.getElementById('memAlgo').value;
    const b = [];
    let st = 0;
    document.querySelectorAll('.block-input input').forEach(inp => {
        const sz = parseInt(inp.value);
        b.push({size:sz, start:st, free:true});
        st += sz;
    });
    const p = [];
    document.querySelectorAll('.mem-process-input').forEach(inp => {
        const f = inp.querySelectorAll('input');
        p.push({pid:f[0].value, size:parseInt(f[1].value)});
    });
    const d = MEM[a](b, p);
    let h = '<h3>Memory Allocation</h3><div class="memory-visual">';
    d.blocks.forEach((bl, i) => {
        const al = d.allocation.find(x => x.block === i);
        h += `<div class="memory-block ${bl.free ? 'free' : 'allocated'}"><strong>Block ${i}</strong><br>Size: ${bl.size}<br>${al ? `${al.pid} (${al.size})` : 'Free'}</div>`;
    });
    h += '</div><h3>Allocation Table</h3><table class="results-table"><tr><th>Process</th><th>Size</th><th>Block</th><th>Status</th></tr>';
    d.allocation.forEach(al => h += `<tr><td>${al.pid}</td><td>${al.size}</td><td>${al.block >= 0 ? al.block : 'N/A'}</td><td>${al.block >= 0 ? '✅ Allocated' : '❌ Not Allocated'}</td></tr>`);
    h += `</table><div class="stats"><div class="stat-card"><h3>${d.fragmentation}</h3><p>Fragmentation</p></div></div>`;
    document.getElementById('memResults').innerHTML = h;
});

// Page UI
document.getElementById('runPage')?.addEventListener('click', () => {
    const a = document.getElementById('pageAlgo').value;
    const f = parseInt(document.getElementById('frames').value);
    const pg = document.getElementById('pageSequence').value.split(',').map(x => parseInt(x.trim()));
    const d = PAGE[a](pg, f);
    let h = '<h3>Page Replacement</h3><div class="page-steps">';
    d.steps.forEach(st => {
        h += `<div class="page-step"><strong>Page ${st.page}</strong><br>${st.hit ? '✅ Hit' : '❌ Miss'}`;
        st.memory.forEach(m => h += `<div class="page-frame ${st.hit ? 'hit' : 'miss'}">${m}</div>`);
        h += '</div>';
    });
    h += `</div><div class="stats"><div class="stat-card"><h3>${d.faults}</h3><p>Faults</p></div><div class="stat-card"><h3>${d.hits}</h3><p>Hits</p></div><div class="stat-card"><h3>${((d.hits/(d.hits+d.faults))*100).toFixed(2)}%</h3><p>Hit Ratio</p></div></div>`;
    document.getElementById('pageResults').innerHTML = h;
});

// Disk UI
document.getElementById('runDisk')?.addEventListener('click', () => {
    const a = document.getElementById('diskAlgo').value;
    const hd = parseInt(document.getElementById('headPos').value);
    const ds = parseInt(document.getElementById('diskSize').value);
    const req = document.getElementById('diskRequests').value.split(',').map(x => parseInt(x.trim()));
    const d = DISK[a](req, hd, ds);
    let h = '<h3>Disk Head Movement</h3><div class="disk-visual"><div class="disk-track"></div>';
    d.sequence.forEach((pos, i) => {
        const l = (pos / ds) * 100;
        h += `<div class="disk-point ${i === 0 ? 'head' : ''}" style="left: ${l}%; top: 50%;" title="${pos}"></div>`;
    });
    h += `</div><h3>Sequence</h3><p>${d.sequence.join(' → ')}</p><div class="stats"><div class="stat-card"><h3>${d.seekTime}</h3><p>Total Seek</p></div><div class="stat-card"><h3>${(d.seekTime/d.sequence.length).toFixed(2)}</h3><p>Avg Seek</p></div></div>`;
    document.getElementById('diskResults').innerHTML = h;
});


