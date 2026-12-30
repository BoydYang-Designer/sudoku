const Store={best(n,sec){try{const k='nm-best-'+n,old=+localStorage.getItem(k)||Infinity;if(sec<old)localStorage.setItem(k,sec);return Math.min(old,sec)}catch(e){return sec}}};
