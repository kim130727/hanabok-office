import ExcelJS from "exceljs";

// No connection definitions, live URLs or registered services in this fixture.
// Cached values are synthetic markers, not results from an external provider.
export const formulas=[
  "CUBEMEMBER(\"LocalFixture\",\"[Dim].[A]\")",
  "CUBEVALUE(\"LocalFixture\",A1)",
  "CUBESET(\"LocalFixture\",\"[Dim].Children\")",
  "CUBESETCOUNT(A3)",
  "CUBERANKEDMEMBER(\"LocalFixture\",A3,1)",
  "CUBEMEMBERPROPERTY(\"LocalFixture\",A1,\"Name\")",
  "CUBEKPIMEMBER(\"LocalFixture\",\"KPI\",1)",
  "RTD(\"Hanabok.MissingFixture\",\"\",\"topic\")",
  "_xlfn.WEBSERVICE(\"offline\")",
  "_xlfn.FILTERXML(\"<root><a>7</a></root>\",\"/root/a\")"
];
export async function externalFixture() {
  const book=new ExcelJS.Workbook(),sheet=book.addWorksheet("계산");
  sheet.addRows([["첫째","둘째"],[3,1],[4,2],[5,3]]);
  sheet.getCell("D2").numFmt="0.00";
  const source=book.addWorksheet("표본");
  formulas.forEach((formula,i)=>{
    source.getCell("A"+(i+1)).value={formula,result:i===0?"표본 항목":i===7?{error:"#N/A"}:i+1};
  });
  source.getCell("B1").value={formula:'IFERROR(_xlfn.WEBSERVICE("offline"),0)',result:0};
  source.getCell("B2").value={formula:'"WEBSERVICE(""offline"")"',result:'WEBSERVICE("offline")'};
  return new Uint8Array(await book.xlsx.writeBuffer());
}
