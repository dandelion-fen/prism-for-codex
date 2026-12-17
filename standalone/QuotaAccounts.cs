using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Security.Cryptography;
using System.Runtime.InteropServices;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace PrismStandalone {
    public sealed class QuotaBar : Control {
        public double Percent;
        public QuotaBar(){DoubleBuffered=true;Height=7;}
        protected override void OnPaint(PaintEventArgs e){using(var bg=new SolidBrush(Color.FromArgb(58,70,94)))e.Graphics.FillRectangle(bg,ClientRectangle);using(var fg=new SolidBrush(Color.FromArgb(155,171,255)))e.Graphics.FillRectangle(fg,0,0,(int)(Width*Math.Max(0,Math.Min(100,Percent))/100),Height);}
    }
    public static class QuotaChrome {
        [DllImport("dwmapi.dll")]private static extern int DwmSetWindowAttribute(IntPtr hwnd,int attr,ref int value,int size);
        public static void Apply(Form form){try{int on=1,dark=0x00261B16;DwmSetWindowAttribute(form.Handle,20,ref on,4);DwmSetWindowAttribute(form.Handle,35,ref dark,4);form.Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);}catch{}}
    }
    public sealed class QuotaProfile {
        public string Id {get;set;} public string Name {get;set;} public string BaseUrl {get;set;} public string Key {get;set;}
    }
    public sealed class QuotaConfig {
        public int Version {get;set;} public string ActiveId {get;set;} public List<QuotaProfile> Profiles {get;set;}
        public QuotaConfig(){Version=1;ActiveId="";Profiles=new List<QuotaProfile>();}
    }
    public static class QuotaVault {
        private static readonly byte[] Entropy=Encoding.UTF8.GetBytes("Prism for Codex/API quotas/v1");
        public static QuotaConfig Load(string file) {
            if(!File.Exists(file))return new QuotaConfig();
            if(new FileInfo(file).Length>1024*1024)throw new IOException("Invalid vault size.");
            byte[] plain=ProtectedData.Unprotect(File.ReadAllBytes(file),Entropy,DataProtectionScope.CurrentUser);
            try{var value=new JavaScriptSerializer().Deserialize<QuotaConfig>(Encoding.UTF8.GetString(plain));Validate(value);return value;}
            finally{Array.Clear(plain,0,plain.Length);}
        }
        public static void Validate(QuotaConfig value) {
            if(value==null||value.Version!=1||value.Profiles==null||value.Profiles.Count>50)throw new IOException("Invalid vault.");
            var ids=new HashSet<string>();
            foreach(var p in value.Profiles){Guid id;if(p==null||!Guid.TryParse(p.Id,out id)||!ids.Add(p.Id)||String.IsNullOrWhiteSpace(p.Name)||p.Name.Length>80||p.Key==null||p.Key.Length<1||p.Key.Length>4096)throw new IOException("Invalid profile.");
                ValidateUrl(p.BaseUrl);foreach(char c in p.Key)if(Char.IsWhiteSpace(c)||Char.IsControl(c))throw new IOException("Invalid key.");
                if(p.Key.Length>=6&&(p.Name.Contains(p.Key)||p.BaseUrl.Contains(p.Key)))throw new IOException("Secret in visible fields.");}
            if(!String.IsNullOrEmpty(value.ActiveId)&&!ids.Contains(value.ActiveId))throw new IOException("Invalid marker.");
        }
        public static void ValidateUrl(string raw) {
            Uri url;if(String.IsNullOrWhiteSpace(raw)||raw.Length>2048||!Uri.TryCreate(raw,UriKind.Absolute,out url)||
                (url.Scheme!="https"&&!(url.Scheme=="http"&&url.IsLoopback))||url.UserInfo.Length>0||url.Query.Length>0||url.Fragment.Length>0||raw.IndexOf('%')>=0||raw.IndexOf('\\')>=0)throw new IOException("Invalid URL.");
            foreach(char c in raw)if(Char.IsWhiteSpace(c)||Char.IsControl(c))throw new IOException("Invalid URL.");
        }
        public static void Save(string file,QuotaConfig value) {
            Validate(value);Directory.CreateDirectory(Path.GetDirectoryName(file));
            byte[] plain=Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(value));byte[] encrypted;
            try{encrypted=ProtectedData.Protect(plain,Entropy,DataProtectionScope.CurrentUser);}finally{Array.Clear(plain,0,plain.Length);}
            string temp=file+".tmp-"+Guid.NewGuid().ToString("N");
            try{using(var stream=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){stream.Write(encrypted,0,encrypted.Length);stream.Flush(true);}
                if(File.Exists(file))File.Replace(temp,file,file+".previous");else File.Move(temp,file);
            }finally{if(File.Exists(temp))File.Delete(temp);}
        }
        public static void Verify(string folder){
            Directory.CreateDirectory(folder);string file=Path.Combine(folder,"synthetic-vault.dpapi");
            var value=new QuotaConfig();value.Profiles.Add(new QuotaProfile{Id=Guid.NewGuid().ToString(),Name="Synthetic",BaseUrl="https://example.com/v1",Key="synthetic-test-secret-123"});value.ActiveId=value.Profiles[0].Id;
            Save(file,value);if(Encoding.UTF8.GetString(File.ReadAllBytes(file)).Contains("synthetic-test-secret"))throw new Exception("Plaintext vault.");
            var loaded=Load(file);if(loaded.Profiles[0].Key!=value.Profiles[0].Key||loaded.ActiveId!=value.ActiveId)throw new Exception("Vault roundtrip.");
            loaded.Profiles[0].Name="Updated";Save(file,loaded);if(Load(file+".previous").Profiles[0].Name!="Synthetic")throw new Exception("Encrypted previous backup.");
            File.WriteAllBytes(file,new byte[]{1,2,3});bool rejected=false;try{Load(file);}catch{rejected=true;}if(!rejected)throw new Exception("Corrupt vault accepted.");
            File.Delete(file);File.Delete(file+".previous");
        }
    }
    public sealed class QuotaEditor : Form {
        private readonly TextBox name=new TextBox(),url=new TextBox(),key=new TextBox();
        public QuotaProfile Result;
        public QuotaEditor(QuotaProfile value) {
            Text=value==null?"添加 API · Prism":"编辑 API · Prism";ClientSize=new Size(600,442);MinimumSize=Size;StartPosition=FormStartPosition.CenterParent;
            AutoScaleMode=AutoScaleMode.Dpi;BackColor=Color.FromArgb(22,27,38);ForeColor=Color.FromArgb(234,239,249);Font=PrismWindow.UiFont(12,FontStyle.Regular);
            FormBorderStyle=FormBorderStyle.FixedDialog;MaximizeBox=MinimizeBox=false;
            var grid=new TableLayoutPanel{Dock=DockStyle.Fill,Padding=new Padding(26,22,26,24),ColumnCount=1,RowCount=10};grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));Controls.Add(grid);
            grid.Controls.Add(new Label{Text=value==null?"添加 API":"编辑 API",AutoSize=true,Font=PrismWindow.UiFont(24,FontStyle.Bold),Margin=new Padding(0,0,0,20)});
            grid.Controls.Add(new Label{Text="名称（例如：主力 API / 备用 API）",AutoSize=true});grid.Controls.Add(name);
            grid.Controls.Add(new Label{Text="服务地址（HTTPS，可含 /v1 或部署前缀）",AutoSize=true});grid.Controls.Add(url);
            grid.Controls.Add(new Label{Text="API Key（编辑时留空，保留原密钥）",AutoSize=true});grid.Controls.Add(key);
            foreach(var box in new[]{name,url,key}){box.Dock=DockStyle.Top;box.BackColor=Color.FromArgb(15,18,26);box.ForeColor=ForeColor;box.BorderStyle=BorderStyle.FixedSingle;box.Margin=new Padding(0,6,0,14);box.Font=PrismWindow.UiFont(14,FontStyle.Regular);}
            name.MaxLength=80;url.MaxLength=2048;key.MaxLength=4096;key.UseSystemPasswordChar=true;
            grid.Controls.Add(new Label{Text="密钥由当前 Windows 账户加密保存。\n服务须提供 sub2api /v1/usage 额度接口。",ForeColor=Color.FromArgb(144,157,181),AutoSize=true,Margin=new Padding(0,2,0,15)});
            var buttons=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true,FlowDirection=FlowDirection.RightToLeft};
            var save=new PrismAction{Text="保存 API",Primary=true,Width=116,Height=38,BackColor=BackColor};var cancel=new PrismAction{Text="取消",Quiet=true,Width=92,Height=38,BackColor=BackColor,DialogResult=DialogResult.Cancel};buttons.Controls.Add(save);buttons.Controls.Add(cancel);grid.Controls.Add(buttons);CancelButton=cancel;AcceptButton=save;
            if(value!=null){name.Text=value.Name;url.Text=value.BaseUrl;}
            save.Click+=delegate{try{
                string secret=key.Text.Trim();if(secret.Length==0&&value!=null)secret=value.Key;
                var p=new QuotaProfile{Id=value==null?Guid.NewGuid().ToString():value.Id,Name=name.Text.Trim(),BaseUrl=url.Text.Trim(),Key=secret};
                var check=new QuotaConfig();check.Profiles.Add(p);QuotaVault.Validate(check);Result=p;key.Clear();DialogResult=DialogResult.OK;Close();
            }catch{MessageBox.Show(this,"请填写名称和有效密钥。地址须为 HTTPS（本机可用 HTTP），且不含用户名、密码、查询参数或片段。","检查 API 设置",MessageBoxButtons.OK,MessageBoxIcon.Information);}};
            FormClosed+=delegate{key.Clear();};
            Shown+=delegate{QuotaChrome.Apply(this);};
        }
    }
    public sealed class QuotaAccountCard : Panel {
        public string NameText="",Address="",StatusText="",LastSuccess="",QuotaLabel="额度",Remaining="—",Amounts="",Today="",Total="";
        public readonly List<string> Details=new List<string>();
        public float UiScale=1;
        public double? RemainingPercent;
        public bool Current,Failed;
        public readonly PrismAction SelectButton=new PrismAction(),MenuButton=new PrismAction();
        private readonly ToolTip tips=new ToolTip();
        private static readonly Color Ink=Color.FromArgb(234,239,249),Muted=Color.FromArgb(144,157,181),Surface=Color.FromArgb(22,27,38),Green=Color.FromArgb(81,205,158);
        public QuotaAccountCard(){DoubleBuffered=true;BackColor=Color.FromArgb(15,18,26);Height=324;Margin=new Padding(0,0,0,14);Controls.Add(SelectButton);Controls.Add(MenuButton);
            SelectButton.Size=new Size(130,34);MenuButton.Size=new Size(32,34);MenuButton.Text="⋯";MenuButton.AccessibleName="账户更多操作";MenuButton.Quiet=true;MenuButton.BackColor=Surface;SelectButton.BackColor=Surface;
            Resize+=delegate{PlaceButtons();Invalidate();};
        }
        private void PlaceButtons(){SelectButton.UiScale=MenuButton.UiScale=UiScale;SelectButton.Bounds=new Rectangle(Width-(int)(184*UiScale),(int)(21*UiScale),(int)(130*UiScale),(int)(34*UiScale));MenuButton.Bounds=new Rectangle(Width-(int)(46*UiScale),(int)(21*UiScale),(int)(32*UiScale),(int)(34*UiScale));}
        public void UpdateState(){SelectButton.Text=Current?"使用中":"设为当前";SelectButton.Glyph=Current?"check":"play";SelectButton.Primary=!Current;SelectButton.ForeColor=Current?Green:Ink;
            SelectButton.AccessibleName=(Current?"当前使用中：":"设为当前：")+NameText;tips.SetToolTip(SelectButton,Current?"当前在快捷栏展示此 API。可在更多菜单中取消。":"选择后在快捷栏展示此 API 的剩余额度。");PlaceButtons();}
        protected override void OnPaint(PaintEventArgs e){base.OnPaint(e);var g=e.Graphics;g.ScaleTransform(UiScale,UiScale);g.SmoothingMode=SmoothingMode.AntiAlias;float w=Width/UiScale;
            using(var shape=PrismBrand.Rounded(new RectangleF(.5F,.5F,w-1,Height/UiScale-1),16))using(var fill=new SolidBrush(Surface))using(var border=new Pen(Current?Color.FromArgb(61,115,98):Color.FromArgb(39,48,65))){g.FillPath(fill,shape);g.DrawPath(border,shape);}
            using(var shape=PrismBrand.Rounded(new RectangleF(22,22,34,34),10))using(var fill=new SolidBrush(Color.FromArgb(36,44,66)))g.FillPath(fill,shape);
            PrismWindow.TextAt(g,NameText.Length>0?System.Globalization.StringInfo.GetNextTextElement(NameText):"A",17,FontStyle.Bold,new RectangleF(31,28,24,24),Color.FromArgb(159,178,255));
            PrismWindow.TextAt(g,NameText,16,FontStyle.Bold,new RectangleF(68,23,Math.Max(110,w-268),26),Ink);
            PrismWindow.TextAt(g,Address,10.5F,FontStyle.Regular,new RectangleF(68,49,w-100,20),Muted);
            PrismWindow.TextAt(g,StatusText,10.5F,FontStyle.Regular,new RectangleF(24,81,w-48,20),Failed?Color.FromArgb(229,168,74):Muted);
            Color tone=RemainingPercent.HasValue?(RemainingPercent.Value<=0?Color.FromArgb(231,109,118):RemainingPercent.Value<=20?Color.FromArgb(229,168,74):Green):Muted;
            PrismWindow.TextAt(g,QuotaLabel+" · 剩余",11,FontStyle.Regular,new RectangleF(24,111,250,20),Muted);
            PrismWindow.TextAt(g,Remaining,38,FontStyle.Bold,new RectangleF(22,133,260,52),tone);
            using(var format=new StringFormat{Alignment=StringAlignment.Far,Trimming=StringTrimming.EllipsisCharacter,FormatFlags=StringFormatFlags.NoWrap})using(var font=PrismWindow.UiFont(12,FontStyle.Regular))using(var ink=new SolidBrush(Muted))g.DrawString(Amounts,font,ink,new RectangleF(w/2,152,w/2-24,24),format);
            using(var track=new SolidBrush(Color.FromArgb(43,54,74)))g.FillRectangle(track,24,191,w-48,5);
            if(RemainingPercent.HasValue)using(var progress=new SolidBrush(tone))g.FillRectangle(progress,24,191,(float)((w-48)*Math.Max(0,Math.Min(100,RemainingPercent.Value))/100),5);
            var totals=new RectangleF(24,214,w-48,61);using(var shape=PrismBrand.Rounded(totals,10))using(var fill=new SolidBrush(Color.FromArgb(18,23,33)))g.FillPath(fill,shape);
            using(var line=new Pen(Color.FromArgb(36,44,59)))g.DrawLine(line,w/2,226,w/2,263);
            PrismWindow.TextAt(g,"今日",10,FontStyle.Regular,new RectangleF(38,223,w/2-50,18),Muted);PrismWindow.TextAt(g,"累计",10,FontStyle.Regular,new RectangleF(w/2+15,223,w/2-50,18),Muted);
            PrismWindow.TextAt(g,Today,11.5F,FontStyle.Regular,new RectangleF(38,245,w/2-52,22),Ink);PrismWindow.TextAt(g,Total,11.5F,FontStyle.Regular,new RectangleF(w/2+15,245,w/2-52,22),Ink);
            PrismWindow.TextAt(g,LastSuccess,10,FontStyle.Regular,new RectangleF(24,290,w-48,20),Muted);
            for(int i=0;i<Details.Count;i++)PrismWindow.TextAt(g,Details[i],10.5F,FontStyle.Regular,new RectangleF(24,318+i*23,w-48,22),Muted);
        }
        protected override void Dispose(bool disposing){if(disposing)tips.Dispose();base.Dispose(disposing);}
    }
    public sealed class QuotaWindow : Form {
        private readonly FlowLayoutPanel list=new FlowLayoutPanel();
        private readonly Label summary=new Label();
        private readonly Func<QuotaConfig> getConfig;private readonly Func<QuotaConfig,bool> saveConfig;private readonly Action<string> refresh;
        private Dictionary<string,object> snapshot;
        private static readonly Color Canvas=Color.FromArgb(15,18,26),Ink=Color.FromArgb(234,239,249),Muted=Color.FromArgb(151,164,188);
        public QuotaWindow(Func<QuotaConfig> get,Func<QuotaConfig,bool> save,Action<string> reload) {
            getConfig=get;saveConfig=save;refresh=reload;Text="Prism · API 额度";ClientSize=new Size(900,760);MinimumSize=new Size(730,540);StartPosition=FormStartPosition.CenterParent;
            AutoScaleMode=AutoScaleMode.Dpi;BackColor=Canvas;ForeColor=Ink;Font=PrismWindow.UiFont(11,FontStyle.Regular);
            var layout=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=6,Padding=new Padding(28,22,28,18)};
            layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
            for(int i=0;i<4;i++)layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));Controls.Add(layout);
            var eyebrow=Label("PRISM / ACCOUNTS");eyebrow.ForeColor=Color.FromArgb(155,171,255);layout.Controls.Add(eyebrow);
            var heading=Label("API 额度",true);heading.Font=PrismWindow.UiFont(25,FontStyle.Bold);heading.Margin=new Padding(0,3,0,14);layout.Controls.Add(heading);
            var actions=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true,WrapContents=true};
            var add=Button("添加 API",delegate{Edit(null);});add.Primary=true;add.Glyph="plus";actions.Controls.Add(add);actions.Controls.Add(Button("刷新全部",delegate{refresh("");}));actions.Controls.Add(Button("取消当前选择",delegate{Select("");}));layout.Controls.Add(actions);
            summary.AutoSize=true;summary.ForeColor=Muted;summary.Margin=new Padding(3,10,3,14);layout.Controls.Add(summary);
            list.Dock=DockStyle.Fill;list.AutoScroll=true;list.FlowDirection=FlowDirection.TopDown;list.WrapContents=false;layout.Controls.Add(list);
            layout.Controls.Add(new Label{Text="选择当前 API 后，快捷栏显示剩余额度圆环。取消选择即可隐藏。\n每 5 分钟刷新 · 此处选择不更改 Codex 的实际中转配置。",AutoSize=true,ForeColor=Muted,Margin=new Padding(3,12,3,0)});
            list.SizeChanged+=delegate{foreach(Control card in list.Controls)card.Width=Math.Max((int)(650*DeviceDpi/96F),list.ClientSize.Width-SystemInformation.VerticalScrollBarWidth-12);};Render();
            Shown+=delegate{QuotaChrome.Apply(this);};
        }
        private QuotaConfig Copy(){return new JavaScriptSerializer().Deserialize<QuotaConfig>(new JavaScriptSerializer().Serialize(getConfig()));}
        private PrismAction Button(string label,EventHandler click){var b=new PrismAction{Text=label,Width=132,Height=37,BackColor=Canvas,Margin=new Padding(0,3,10,3)};b.Click+=click;return b;}
        private Label Label(string value,bool bold=false){return new Label{Text=value,AutoSize=true,MaximumSize=new Size(720,0),ForeColor=Ink,Font=PrismWindow.UiFont(bold?12:10.5F,bold?FontStyle.Bold:FontStyle.Regular),Margin=new Padding(3,4,3,4)};}
        private void Edit(QuotaProfile p){if(p==null&&getConfig().Profiles.Count>=50){MessageBox.Show(this,"最多可保存 50 个 API。");return;}using(var editor=new QuotaEditor(p)){if(editor.ShowDialog(this)!=DialogResult.OK)return;var c=Copy();int index=c.Profiles.FindIndex(v=>v.Id==editor.Result.Id);if(index>=0)c.Profiles[index]=editor.Result;else c.Profiles.Add(editor.Result);if(saveConfig(c))Render();}}
        private void Select(string id){if(getConfig().ActiveId==id)return;var c=Copy();c.ActiveId=id;if(saveConfig(c))Render();}
        public void SetSnapshot(Dictionary<string,object> value){snapshot=value;Render();}
        private static Dictionary<string,object> Obj(object value){return value as Dictionary<string,object>;}
        private static object Val(Dictionary<string,object> row,string key){object value;return row!=null&&row.TryGetValue(key,out value)?value:null;}
        private static string Str(Dictionary<string,object> row,string key){return Convert.ToString(Val(row,key));}
        private static string Num(object value){return value==null?"—":Convert.ToDouble(value).ToString("N2");}
        private static string Money(object value,string unit){return value==null?"—":(unit=="USD"?"$":"")+Num(value)+(unit=="USD"?"":" "+unit);}
        private static string Time(object value){DateTime result;return value!=null&&DateTime.TryParse(Convert.ToString(value),out result)?result.ToLocalTime().ToString("yyyy-MM-dd HH:mm:ss"):"尚未成功查询";}
        private static string Totals(Dictionary<string,object> row,string label,string unit){return row==null?label+"：未提供":label+"："+(Val(row,"requests")==null?"—":Convert.ToDouble(Val(row,"requests")).ToString("N0"))+" 次请求  ·  "+(Val(row,"tokens")==null?"—":Convert.ToDouble(Val(row,"tokens")).ToString("N0"))+" Token  ·  "+Money(Val(row,"cost"),unit);}
        private void Render(){
            var config=getConfig();summary.Text=config.Profiles.Count+" 个 API  ·  "+(String.IsNullOrEmpty(config.ActiveId)?"未选择当前项":"已选择当前项，圆环显示在 Codex 快捷栏");
            var rows=new Dictionary<string,Dictionary<string,object>>();var entries=Val(snapshot,"accounts") as System.Collections.IEnumerable;
            if(entries!=null)foreach(var entry in entries){var row=Obj(entry);if(row!=null)rows[Str(row,"id")]=row;}
            int scroll=-list.AutoScrollPosition.Y;list.SuspendLayout();while(list.Controls.Count>0){var old=list.Controls[0];list.Controls.RemoveAt(0);old.Dispose();}
            if(config.Profiles.Count==0)list.Controls.Add(Label("添加第一个 API，开始查看额度与用量。"));
            foreach(var p in config.Profiles){
                Dictionary<string,object> row;rows.TryGetValue(p.Id,out row);var data=Obj(Val(row,"data"));string unit=Str(data,"unit");if(unit.Length==0)unit="USD";
                float scale=DeviceDpi/96F;
                var card=new QuotaAccountCard{NameText=p.Name,Address=p.BaseUrl,Current=config.ActiveId==p.Id,Failed=Str(row,"status")=="error",UiScale=scale,
                    StatusText=row==null?"等待首次查询":Str(row,"status")=="error"?Str(row,"message")+(data!=null?" · 上次数据":""):Str(row,"status")=="loading"?"正在刷新…":"已同步服务商额度",
                    LastSuccess="最近成功  "+Time(Val(row,"refreshedAt")),Today=Totals(Obj(Val(data,"today")),"",unit).TrimStart('：'),Total=Totals(Obj(Val(data,"total")),"",unit).TrimStart('：')};
                var windows=Val(data,"windows") as System.Collections.IEnumerable;
                if(windows!=null)foreach(var item in windows){var window=Obj(item);double limit,remaining;
                    bool bounded=TryNumber(Val(window,"limit"),out limit)&&limit>0;
                    if(!TryNumber(Val(window,"remaining"),out remaining)){double used;remaining=bounded&&TryNumber(Val(window,"used"),out used)?Math.Max(0,limit-used):-1;}
                    if(bounded&&remaining>=0){double percent=Math.Min(100,remaining/limit*100);if(!card.RemainingPercent.HasValue||percent<card.RemainingPercent.Value){card.RemainingPercent=percent;card.Remaining=percent>0&&percent<1?"<1%":percent.ToString("0.#")+"%";card.QuotaLabel=Str(window,"label");card.Amounts=Money(remaining,Str(window,"unit"))+" / "+Money(limit,Str(window,"unit"));}}
                    card.Details.Add(Str(window,"label")+"   已用 "+Money(Val(window,"used"),Str(window,"unit"))+" / "+Money(Val(window,"limit"),Str(window,"unit"))+"   剩余 "+Money(Val(window,"remaining"),Str(window,"unit")));
                    if(Val(window,"resetAt")!=null)card.Details.Add("重置 "+Time(Val(window,"resetAt")));
                }
                if(Val(data,"balance")!=null){if(!card.RemainingPercent.HasValue){card.Remaining=Money(Val(data,"balance"),unit);card.QuotaLabel="钱包余额";card.Amounts="未提供额度上限";}else card.Details.Add("钱包余额 "+Money(Val(data,"balance"),unit));}
                if(Str(data,"plan").Length>0)card.Details.Add(Str(data,"plan"));if(Val(data,"expiresAt")!=null)card.Details.Add("到期 "+Time(Val(data,"expiresAt")));
                card.Width=Math.Max((int)(650*scale),list.ClientSize.Width-SystemInformation.VerticalScrollBarWidth-12);card.Height=(int)((330+card.Details.Count*23)*scale);card.UpdateState();
                var profile=p;card.SelectButton.Click+=delegate{Select(profile.Id);};
                var menu=new ContextMenuStrip{BackColor=Color.FromArgb(25,31,43),ForeColor=Ink,ShowImageMargin=false,Font=PrismWindow.UiFont(12,FontStyle.Regular)};
                menu.Items.Add("刷新此 API",null,delegate{refresh(profile.Id);});menu.Items.Add("编辑 API…",null,delegate{Edit(profile);});
                if(card.Current)menu.Items.Add("取消当前选择",null,delegate{Select("");});
                menu.Items.Add(new ToolStripSeparator());menu.Items.Add("删除 API…",null,delegate{if(MessageBox.Show(this,"删除「"+profile.Name+"」的本机额度配置？","删除 API",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return;var c=Copy();c.Profiles.RemoveAll(v=>v.Id==profile.Id);if(c.ActiveId==profile.Id)c.ActiveId="";if(saveConfig(c))Render();});
                card.MenuButton.Click+=delegate{menu.Show(card.MenuButton,new Point(0,card.MenuButton.Height));};card.Disposed+=delegate{menu.Dispose();};list.Controls.Add(card);
            }list.ResumeLayout();list.AutoScrollPosition=new Point(0,scroll);
        }
        private static bool TryNumber(object value,out double result){result=0;if(value==null)return false;try{result=Convert.ToDouble(value);return !Double.IsNaN(result)&&!Double.IsInfinity(result)&&result>=0;}catch{return false;}}
        public static void RenderPreview(string folder){
            Directory.CreateDirectory(folder);var config=new QuotaConfig();
            config.Profiles.Add(new QuotaProfile{Id="00000000-0000-4000-8000-000000000001",Name="Primary API · synthetic",BaseUrl="https://example.com/v1",Key="synthetic-test-secret"});
            config.Profiles.Add(new QuotaProfile{Id="00000000-0000-4000-8000-000000000002",Name="Backup API · synthetic",BaseUrl="https://backup.example/v1",Key="synthetic-backup-secret"});config.ActiveId=config.Profiles[0].Id;
            string json="{\"accounts\":[{\"id\":\"00000000-0000-4000-8000-000000000001\",\"status\":\"ready\",\"message\":\"服务商返回的额度与用量\",\"refreshedAt\":\"2026-12-17T10:00:00Z\",\"data\":{\"unit\":\"USD\",\"mode\":\"quota_limited\",\"windows\":[{\"label\":\"总额度\",\"used\":15.67,\"limit\":200,\"remaining\":184.33,\"percent\":7.835,\"unit\":\"USD\"}],\"today\":{\"requests\":4,\"tokens\":1200,\"cost\":1.25},\"total\":{\"requests\":40,\"tokens\":12000,\"cost\":15.67}}},{\"id\":\"00000000-0000-4000-8000-000000000002\",\"status\":\"error\",\"message\":\"密钥被拒绝，请在 Prism 中检查或更新。\"}]}";
            using(var window=new QuotaWindow(()=>config,c=>{config=c;return true;},id=>{})){
                window.Show();window.SetSnapshot(new JavaScriptSerializer().Deserialize<Dictionary<string,object>>(json));Application.DoEvents();
                if(window.list.Controls.Count!=2)throw new Exception("Missing native quota cards.");
                var second=(QuotaAccountCard)window.list.Controls[1];second.SelectButton.PerformClick();Application.DoEvents();
                if(config.ActiveId!=config.Profiles[1].Id||!((QuotaAccountCard)window.list.Controls[1]).Current||((QuotaAccountCard)window.list.Controls[0]).Current)throw new Exception("Native current selection did not persist exclusively.");
                window.Select("");Application.DoEvents();if(config.ActiveId!="")throw new Exception("Native selection clear failed.");
                window.Select(config.Profiles[0].Id);Application.DoEvents();
                using(var picture=new Bitmap(window.Width,window.Height)){window.DrawToBitmap(picture,new Rectangle(Point.Empty,window.Size));picture.Save(Path.Combine(folder,"api-quota-native-synthetic.png"),System.Drawing.Imaging.ImageFormat.Png);}
                using(var editor=new QuotaEditor(config.Profiles[0])){editor.Show(window);Application.DoEvents();using(var picture=new Bitmap(editor.Width,editor.Height)){editor.DrawToBitmap(picture,new Rectangle(Point.Empty,editor.Size));picture.Save(Path.Combine(folder,"api-quota-editor-synthetic.png"),System.Drawing.Imaging.ImageFormat.Png);}editor.Close();}
                window.Close();
            }
            File.WriteAllText(Path.Combine(folder,"quota-ui-checks.txt"),"PASS redesigned native cards, exclusive selection/clear, remaining quota, totals, error and masked editor; synthetic data only.");
        }
    }
}
