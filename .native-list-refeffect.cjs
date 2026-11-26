
const { Project, SyntaxKind } = require("ts-morph");
const project = new Project({ tsConfigFilePath: "tsconfig.json" });
for(const file of project.getSourceFiles()){
  const p=file.getFilePath();
  if(!/\/src\//.test(p)) continue;
  for(const call of file.getDescendantsOfKind(SyntaxKind.CallExpression)){
    if(call.getExpression().getText()!=="createRefEffect") continue;
    const fn=call.getArguments()[0];
    const body=fn && fn.getBody && fn.getBody();
    if(body && body.getKind()===SyntaxKind.Block){
      console.log("=== "+p.replace(process.cwd(),""));
      console.log(body.getText().slice(0,500));
    }
  }
}
