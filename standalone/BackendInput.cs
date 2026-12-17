using System;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;

namespace PrismStandalone {
    public static class BackendInput {
        public static void WriteLine(Process process,string json) {
            // .NET Framework's redirected StandardInput writer follows the local
            // code page. Node reads UTF-8; write explicit bytes with no BOM.
            byte[] bytes=new UTF8Encoding(false,true).GetBytes(json+"\n");
            try{var stream=process.StandardInput.BaseStream;stream.Write(bytes,0,bytes.Length);stream.Flush();}
            finally{Array.Clear(bytes,0,bytes.Length);}
        }
    }
    // Isolated developer fixture: never reads a vault or a Codex session.
    public static class BackendInputFixture {
        public static int Main(string[] args) {
            try {
                using(var process=new Process()) {
                    process.StartInfo=new ProcessStartInfo(args[0],"\""+args[1]+"\""){
                        UseShellExecute=false,CreateNoWindow=true,RedirectStandardInput=true,RedirectStandardOutput=true,RedirectStandardError=true,
                        StandardOutputEncoding=new UTF8Encoding(false,true),StandardErrorEncoding=new UTF8Encoding(false,true)};
                    process.Start();
                    try {
                        var serializer=new JavaScriptSerializer();
                        foreach(string name in new[]{"王少","主力 API · 中文","日本語 / Кириллица / 🌈"}) {
                            var sent=new System.Collections.Generic.Dictionary<string,string>{{"name",name},{"file","C:\\测试目录\\历史用量.json"},{"key","synthetic-fixture-key"}};
                            BackendInput.WriteLine(process,serializer.Serialize(sent));
                            string line=process.StandardOutput.ReadLine();
                            var received=serializer.Deserialize<System.Collections.Generic.Dictionary<string,string>>(line);
                            foreach(var pair in sent)if(received[pair.Key]!=pair.Value)throw new Exception("Unicode pipe roundtrip mismatch.");
                        }
                        Console.WriteLine("PASS native-to-Node Unicode names, paths and supplementary characters; no fixture values logged.");return 0;
                    }finally{if(!process.HasExited)process.Kill();process.WaitForExit();}
                }
            }catch{Console.Error.WriteLine("FAIL native-to-Node Unicode pipe roundtrip.");return 1;}
        }
    }
}
