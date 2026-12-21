require('./sheets.cjs').addBlock(process.argv.includes('--only5')).catch(e=>{console.error(e.message);process.exitCode=1})
