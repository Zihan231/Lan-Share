using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Text.RegularExpressions;
using System.Windows.Forms;

namespace LanShareLauncher
{
    public class MainForm : Form
    {
        private readonly string projectDir;
        private Process serverProc;
        private Label statusDot;
        private Label statusLabel;
        private TextBox lanUrlBox;
        private Button copyBtn;
        private Button openBtn;
        private Button toggleBtn;
        private Button firewallBtn;
        private RichTextBox logBox;
        private string localUrl = "http://localhost:7420";
        private string lanUrl = "";
        private bool autoOpened = false;

        public MainForm(string rootDir)
        {
            this.projectDir = rootDir;
            this.Text = "LANShare Server";
            this.Size = new Size(560, 440);
            this.MinimumSize = new Size(500, 380);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(15, 23, 42);
            this.ForeColor = Color.FromArgb(241, 245, 249);
            this.Font = new Font("Segoe UI", 9.5f, FontStyle.Regular);
            this.Icon = CreateAppIcon();

            Panel header = new Panel();
            header.Dock = DockStyle.Top;
            header.Height = 68;
            header.Padding = new Padding(18, 14, 18, 10);
            header.BackColor = Color.FromArgb(30, 41, 59);

            Label title = new Label();
            title.Text = "LANShare";
            title.Font = new Font("Segoe UI", 15f, FontStyle.Bold);
            title.ForeColor = Color.White;
            title.AutoSize = true;
            title.Location = new Point(18, 12);
            header.Controls.Add(title);

            Label subtitle = new Label();
            subtitle.Text = "Offline LAN Chat & P2P File Sharing Host";
            subtitle.Font = new Font("Segoe UI", 8.5f, FontStyle.Regular);
            subtitle.ForeColor = Color.FromArgb(148, 163, 184);
            subtitle.AutoSize = true;
            subtitle.Location = new Point(20, 40);
            header.Controls.Add(subtitle);

            statusDot = new Label();
            statusDot.Text = "●";
            statusDot.Font = new Font("Segoe UI", 12f, FontStyle.Bold);
            statusDot.ForeColor = Color.FromArgb(245, 158, 11);
            statusDot.AutoSize = true;
            statusDot.Location = new Point(390, 22);
            statusDot.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            header.Controls.Add(statusDot);

            statusLabel = new Label();
            statusLabel.Text = "Starting...";
            statusLabel.Font = new Font("Segoe UI", 10f, FontStyle.Bold);
            statusLabel.ForeColor = Color.FromArgb(245, 158, 11);
            statusLabel.AutoSize = true;
            statusLabel.Location = new Point(410, 24);
            statusLabel.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            header.Controls.Add(statusLabel);

            Panel body = new Panel();
            body.Dock = DockStyle.Fill;
            body.Padding = new Padding(18, 14, 18, 14);

            Label shareLbl = new Label();
            shareLbl.Text = "Share on LAN (other PCs & phones on same Wi-Fi):";
            shareLbl.ForeColor = Color.FromArgb(148, 163, 184);
            shareLbl.AutoSize = true;
            shareLbl.Location = new Point(18, 14);
            body.Controls.Add(shareLbl);

            lanUrlBox = new TextBox();
            lanUrlBox.ReadOnly = true;
            lanUrlBox.BackColor = Color.FromArgb(30, 41, 59);
            lanUrlBox.ForeColor = Color.FromArgb(56, 189, 248);
            lanUrlBox.BorderStyle = BorderStyle.FixedSingle;
            lanUrlBox.Font = new Font("Consolas", 11f, FontStyle.Bold);
            lanUrlBox.Location = new Point(18, 36);
            lanUrlBox.Size = new Size(410, 28);
            lanUrlBox.Anchor = AnchorStyles.Top | AnchorStyles.Left | AnchorStyles.Right;
            lanUrlBox.Text = "Starting server...";
            body.Controls.Add(lanUrlBox);

            copyBtn = new Button();
            copyBtn.Text = "Copy Link";
            copyBtn.FlatStyle = FlatStyle.Flat;
            copyBtn.FlatAppearance.BorderColor = Color.FromArgb(51, 65, 85);
            copyBtn.BackColor = Color.FromArgb(30, 41, 59);
            copyBtn.ForeColor = Color.White;
            copyBtn.Location = new Point(436, 35);
            copyBtn.Size = new Size(90, 28);
            copyBtn.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            copyBtn.Cursor = Cursors.Hand;
            copyBtn.Click += OnCopyClick;
            body.Controls.Add(copyBtn);

            openBtn = new Button();
            openBtn.Text = "Open LANShare in Browser";
            openBtn.FlatStyle = FlatStyle.Flat;
            openBtn.FlatAppearance.BorderSize = 0;
            openBtn.BackColor = Color.FromArgb(16, 185, 129);
            openBtn.ForeColor = Color.White;
            openBtn.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            openBtn.Location = new Point(18, 76);
            openBtn.Size = new Size(210, 36);
            openBtn.Cursor = Cursors.Hand;
            openBtn.Enabled = false;
            openBtn.Click += delegate { OpenBrowser(localUrl); };
            body.Controls.Add(openBtn);

            toggleBtn = new Button();
            toggleBtn.Text = "Stop Server";
            toggleBtn.FlatStyle = FlatStyle.Flat;
            toggleBtn.FlatAppearance.BorderSize = 0;
            toggleBtn.BackColor = Color.FromArgb(239, 68, 68);
            toggleBtn.ForeColor = Color.White;
            toggleBtn.Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
            toggleBtn.Location = new Point(238, 76);
            toggleBtn.Size = new Size(130, 36);
            toggleBtn.Cursor = Cursors.Hand;
            toggleBtn.Click += OnToggleClick;
            body.Controls.Add(toggleBtn);

            firewallBtn = new Button();
            firewallBtn.Text = "Allow Firewall";
            firewallBtn.FlatStyle = FlatStyle.Flat;
            firewallBtn.FlatAppearance.BorderColor = Color.FromArgb(51, 65, 85);
            firewallBtn.BackColor = Color.FromArgb(30, 41, 59);
            firewallBtn.ForeColor = Color.FromArgb(203, 213, 225);
            firewallBtn.Location = new Point(378, 76);
            firewallBtn.Size = new Size(148, 36);
            firewallBtn.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            firewallBtn.Cursor = Cursors.Hand;
            firewallBtn.Click += OnFirewallClick;
            body.Controls.Add(firewallBtn);

            Label logLbl = new Label();
            logLbl.Text = "Server Output:";
            logLbl.ForeColor = Color.FromArgb(148, 163, 184);
            logLbl.AutoSize = true;
            logLbl.Location = new Point(18, 124);
            body.Controls.Add(logLbl);

            logBox = new RichTextBox();
            logBox.ReadOnly = true;
            logBox.BackColor = Color.FromArgb(9, 14, 26);
            logBox.ForeColor = Color.FromArgb(203, 213, 225);
            logBox.BorderStyle = BorderStyle.None;
            logBox.Font = new Font("Consolas", 9f, FontStyle.Regular);
            logBox.Location = new Point(18, 146);
            logBox.Size = new Size(508, 170);
            logBox.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
            body.Controls.Add(logBox);

            this.Controls.Add(body);
            this.Controls.Add(header);

            this.Shown += delegate { StartServer(); };
            this.FormClosing += delegate { StopServer(); };
        }

        private void AppendLog(string line)
        {
            if (string.IsNullOrEmpty(line)) return;
            if (this.InvokeRequired)
            {
                this.BeginInvoke(new Action<string>(AppendLog), line);
                return;
            }
            logBox.AppendText(line + Environment.NewLine);
            logBox.ScrollToCaret();

            Match mLocal = Regex.Match(line, @"This computer:\s+(http://localhost:\d+)");
            if (mLocal.Success)
            {
                localUrl = mLocal.Groups[1].Value.Trim();
                SetStatus("Running", Color.FromArgb(16, 185, 129));
                openBtn.Enabled = true;
                if (!autoOpened)
                {
                    autoOpened = true;
                    OpenBrowser(localUrl);
                }
            }

            Match mLan = Regex.Match(line, @"Share on LAN:\s+(http://[^\s]+)");
            if (mLan.Success && string.IsNullOrEmpty(lanUrl))
            {
                lanUrl = mLan.Groups[1].Value.Trim();
                lanUrlBox.Text = lanUrl;
            }
        }

        private void SetStatus(string text, Color color)
        {
            if (this.InvokeRequired)
            {
                this.BeginInvoke(new Action<string, Color>(SetStatus), text, color);
                return;
            }
            statusLabel.Text = text;
            statusLabel.ForeColor = color;
            statusDot.ForeColor = color;
        }

        private void StartServer()
        {
            if (serverProc != null && !serverProc.HasExited) return;
            lanUrl = "";
            lanUrlBox.Text = "Starting server...";
            SetStatus("Starting...", Color.FromArgb(245, 158, 11));
            toggleBtn.Text = "Stop Server";
            toggleBtn.BackColor = Color.FromArgb(239, 68, 68);

            string distIndex = Path.Combine(projectDir, "client", "dist", "index.html");
            string cmdArgs = File.Exists(distIndex)
                ? "/c npm.cmd start"
                : "/c npm.cmd run build && npm.cmd start";

            AppendLog("> Starting LANShare in " + projectDir);

            ProcessStartInfo psi = new ProcessStartInfo();
            psi.FileName = "cmd.exe";
            psi.Arguments = cmdArgs;
            psi.WorkingDirectory = projectDir;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            psi.RedirectStandardOutput = true;
            psi.RedirectStandardError = true;

            try
            {
                serverProc = new Process();
                serverProc.StartInfo = psi;
                serverProc.EnableRaisingEvents = true;
                serverProc.OutputDataReceived += delegate(object s, DataReceivedEventArgs e) { AppendLog(e.Data); };
                serverProc.ErrorDataReceived += delegate(object s, DataReceivedEventArgs e) { AppendLog(e.Data); };
                serverProc.Exited += delegate
                {
                    SetStatus("Stopped", Color.FromArgb(148, 163, 184));
                    if (this.IsHandleCreated)
                    {
                        this.BeginInvoke(new Action(delegate
                        {
                            openBtn.Enabled = false;
                            lanUrlBox.Text = "Server stopped";
                            toggleBtn.Text = "Start Server";
                            toggleBtn.BackColor = Color.FromArgb(16, 185, 129);
                        }));
                    }
                };
                serverProc.Start();
                serverProc.BeginOutputReadLine();
                serverProc.BeginErrorReadLine();
            }
            catch (Exception ex)
            {
                AppendLog("Error starting server: " + ex.Message);
                SetStatus("Error", Color.FromArgb(239, 68, 68));
            }
        }

        private void StopServer()
        {
            if (serverProc == null) return;
            try
            {
                if (!serverProc.HasExited)
                {
                    ProcessStartInfo killPsi = new ProcessStartInfo();
                    killPsi.FileName = "taskkill.exe";
                    killPsi.Arguments = "/F /T /PID " + serverProc.Id;
                    killPsi.CreateNoWindow = true;
                    killPsi.UseShellExecute = false;
                    Process killProc = Process.Start(killPsi);
                    if (killProc != null) killProc.WaitForExit(3000);
                }
            }
            catch
            {
            }
            finally
            {
                serverProc = null;
            }
        }

        private void OnToggleClick(object sender, EventArgs e)
        {
            if (serverProc != null && !serverProc.HasExited)
            {
                AppendLog("> Stopping server...");
                StopServer();
            }
            else
            {
                StartServer();
            }
        }

        private void OnCopyClick(object sender, EventArgs e)
        {
            string target = !string.IsNullOrEmpty(lanUrl) ? lanUrl : localUrl;
            try
            {
                Clipboard.SetText(target);
                copyBtn.Text = "Copied!";
                Timer t = new Timer();
                t.Interval = 1500;
                t.Tick += delegate
                {
                    copyBtn.Text = "Copy Link";
                    t.Stop();
                    t.Dispose();
                };
                t.Start();
            }
            catch
            {
            }
        }

        private void OnFirewallClick(object sender, EventArgs e)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo();
                psi.FileName = "netsh.exe";
                psi.Arguments = "advfirewall firewall add rule name=\"LANShare\" dir=in action=allow protocol=TCP localport=7420-7422,7443-7445 profile=private";
                psi.Verb = "runas";
                psi.UseShellExecute = true;
                psi.WindowStyle = ProcessWindowStyle.Hidden;
                Process p = Process.Start(psi);
                if (p != null) p.WaitForExit(5000);
                AppendLog("> Firewall rule added for ports 7420-7422, 7443-7445 (Private network).");
            }
            catch (Exception ex)
            {
                AppendLog("> Firewall setup cancelled or failed: " + ex.Message);
            }
        }

        private void OpenBrowser(string url)
        {
            try
            {
                Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
            }
            catch
            {
            }
        }

        private static Icon CreateAppIcon()
        {
            Bitmap bmp = new Bitmap(64, 64);
            using (Graphics g = Graphics.FromImage(bmp))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias;
                using (SolidBrush bg = new SolidBrush(Color.FromArgb(16, 185, 129)))
                {
                    g.FillEllipse(bg, 2, 2, 60, 60);
                }
                using (Pen p = new Pen(Color.White, 4.5f))
                {
                    g.DrawLine(p, 20, 32, 42, 18);
                    g.DrawLine(p, 20, 32, 42, 46);
                }
                using (SolidBrush fg = new SolidBrush(Color.White))
                {
                    g.FillEllipse(fg, 13, 25, 14, 14);
                    g.FillEllipse(fg, 36, 11, 13, 13);
                    g.FillEllipse(fg, 36, 40, 13, 13);
                }
            }
            return Icon.FromHandle(bmp.GetHicon());
        }

        [STAThread]
        public static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            string exeDir = AppDomain.CurrentDomain.BaseDirectory;
            if (!File.Exists(Path.Combine(exeDir, "package.json")) && Directory.Exists(@"D:\Zihan\Lan Share"))
            {
                exeDir = @"D:\Zihan\Lan Share";
            }
            Application.Run(new MainForm(exeDir));
        }
    }
}
