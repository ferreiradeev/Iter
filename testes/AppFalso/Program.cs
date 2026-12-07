using System.Windows.Forms;

ApplicationConfiguration.Initialize();
Application.Run(new LoginForm());

class LoginForm : Form
{
    public LoginForm()
    {
        Name = "LoginForm"; Text = "Login"; ClientSize = new(300, 160); StartPosition = FormStartPosition.CenterScreen;
        var usuario = new TextBox { Name = "txtUsuario", Left = 20, Top = 20, Width = 250 };
        var senha = new TextBox { Name = "txtSenha", Left = 20, Top = 55, Width = 250, UseSystemPasswordChar = true };
        var erro = new Label { Name = "lblErro", Left = 20, Top = 125, Width = 250, ForeColor = System.Drawing.Color.Red };
        var entrar = new Button { Name = "btnEntrar", Text = "&Entrar", Left = 20, Top = 90, Width = 100 };
        entrar.Click += (_, _) =>
        {
            if (usuario.Text == "teste" && senha.Text == "123") { Hide(); new PrincipalForm(this).Show(); }
            else erro.Text = "Usuário ou senha inválidos";
        };
        Controls.AddRange([usuario, senha, entrar, erro]);
    }
}

class PrincipalForm : Form
{
    public PrincipalForm(Form login)
    {
        Name = "PrincipalForm"; Text = "Atendimento - Principal"; ClientSize = new(500, 300);
        var menu = new MenuStrip { Name = "menuPrincipal" };
        var atendimento = new ToolStripMenuItem("&Atendimento") { Name = "menuAtendimento" };
        var checklist = new ToolStripMenuItem("&Checklist") { Name = "menuChecklist" };
        checklist.Click += (_, _) => new ChecklistForm().Show();
        atendimento.DropDownItems.Add(checklist);
        menu.Items.Add(atendimento);
        MainMenuStrip = menu; Controls.Add(menu);
        FormClosed += (_, _) => login.Close();
    }
}

class ChecklistForm : Form
{
    public ChecklistForm()
    {
        Name = "ChecklistForm"; Text = "Checklist"; ClientSize = new(320, 200);
        Controls.Add(new CheckBox { Name = "chkItem1", Text = "Item 1", Left = 20, Top = 20 });
        Controls.Add(new Button { Name = "btnSalvar", Text = "Salvar", Left = 20, Top = 60 });
    }
}
