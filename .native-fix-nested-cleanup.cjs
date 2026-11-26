
const fs=require("fs"),path=require("path");
function walk(p,out=[]){const st=fs.statSync(p);if(st.isDirectory())for(const e of fs.readdirSync(p))walk(path.join(p,e),out);else if(/\.tsx?$/.test(p))out.push(p);return out;}
let count=0;
for(const p of walk("src")){
  let t=fs.readFileSync(p,"utf8");
  const next=t.replace(/return \(\) => \{\s*\(\) => ([^;]+);\s*\};/g,(m,expr)=>{count++;return "return () => "+expr+";";});
  if(next!==t) fs.writeFileSync(p,next);
}
console.log("fixed nested arrows",count);
