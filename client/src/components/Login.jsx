
function Login() {
  return (
    <div className="login-container">
      <h1>Testify</h1>
      <p>Welcome back! Login to continue.</p>

      <form>
        <input type="email" placeholder="Email address" required />
        <input type="password" placeholder="Password" required />
        <button type="submit">Login</button>
      </form>
    </div>
  );
}

export default Login;
