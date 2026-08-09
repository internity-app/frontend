const fs = require('fs');
const path = require('path');

const files = [
    'D:/Code Programming/Internity - Jurnal PKL/frontend-jurnalpkl/src/app/dashboard/placements/[id]/edit/page.tsx',
    'D:/Code Programming/Internity - Jurnal PKL/frontend-jurnalpkl/src/app/dashboard/company/validate-weekly/_components/WeeklyDetailModal.tsx'
];

// Replace double fallbacks
files.forEach(f => {
    if (fs.existsSync(f)) {
        let content = fs.readFileSync(f, 'utf8');
        content = content.replace(/supervisorObj\?\.full_name \|\| supervisorObj\?\.user\?\.full_name/g, 'supervisorObj?.full_name');
        content = content.replace(/placementDetail\?\.internship_period\?\.id \|\| placementDetail\?\.internship_period_id/g, 'placementDetail?.internship_period?.id');
        content = content.replace(/selectedApproval\?\.internship_placement \|\| selectedApproval\?\.placement/g, 'selectedApproval?.internship_placement');
        fs.writeFileSync(f, content, 'utf8');
        console.log('Fixed double fallback in:', f);
    }
});
