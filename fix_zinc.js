const fs = require('fs');
const path = require('path');

const directories = [
    'placements',
    'company/allocations',
    'company/schedules',
    'company/shifts',
    'company/validate-attendance',
    'company/validate-journal',
    'company/validate-weekly',
    'follow-ups',
    'chats'
];

const basePath = 'D:/Code Programming/Internity - Jurnal PKL/frontend-jurnalpkl/src/app/dashboard';

function processFile(filePath) {
    let content = fs.readFileSync(filePath, 'utf-8');
    let original = content;

    // Replace zinc colors
    content = content.replace(/bg-zinc-[0-9]+/g, 'bg-bg');
    content = content.replace(/text-zinc-400|text-zinc-500|text-zinc-600/g, 'text-text-muted');
    content = content.replace(/text-zinc-700|text-zinc-800|text-zinc-900|text-zinc-950/g, 'text-navy');
    content = content.replace(/border-zinc-[0-9]+/g, 'border-border');
    content = content.replace(/ring-zinc-[0-9]+/g, 'ring-border');
    content = content.replace(/fill-zinc-[0-9]+/g, 'fill-text-muted');

    if (content !== original) {
        fs.writeFileSync(filePath, content, 'utf-8');
        console.log('Fixed zinc colors in:', filePath);
    }
}

function walk(dir) {
    if (!fs.existsSync(dir)) return;
    const list = fs.readdirSync(dir);
    for (const file of list) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
            walk(fullPath);
        } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
            processFile(fullPath);
        }
    }
}

directories.forEach(d => walk(path.join(basePath, d)));
