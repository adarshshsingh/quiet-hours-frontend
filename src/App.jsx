import { useEffect, useMemo, useState } from "react";
import { api } from "./api/client";

const tabs = ["dashboard", "profiles", "automations", "activity", "onboarding"];

const onboardingSteps = [
  "Grant Android DND + notification permissions",
  "Connect Google/Microsoft calendar",
  "Enable office geofence",
  "Configure emergency contact exceptions",
  "Enable encrypted sync backup",
];

export default function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [profiles, setProfiles] = useState([]);
  const [rules, setRules] = useState([]);
  const [devices, setDevices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ trigger_checks: 0, successful_applies: 0, retries: 0, manual_overrides: 0 });
  const [activeProfileId, setActiveProfileId] = useState("profile_sleep");
  const [ctx, setCtx] = useState({ meeting: false, office: false, sleep: true, uncertain: false });

  const [profileForm, setProfileForm] = useState({
    name: "",
    description: "",
    actions: { phone_dnd: true, desktop_focus: true, priority_only: true },
  });

  const [ruleForm, setRuleForm] = useState({ trigger: "meeting", profile_id: "", exception_policy: "favorites" });
  const [onboarding, setOnboarding] = useState([false, false, false, false, false]);
  const [message, setMessage] = useState("");

  const accuracy = useMemo(() => {
    if (!stats.trigger_checks) return 0;
    return Math.round((stats.successful_applies / stats.trigger_checks) * 100);
  }, [stats]);

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    if (!ruleForm.profile_id && profiles.length > 0) {
      const defaultProfile = profiles.find((p) => p.name !== "Normal") || profiles[0];
      setRuleForm((prev) => ({ ...prev, profile_id: defaultProfile.id }));
    }
  }, [profiles, ruleForm.profile_id]);

  async function refreshAll() {
    try {
      const [p, r, d, l, s] = await Promise.all([
        api.getProfiles(),
        api.getRules(),
        api.getDevices(),
        api.getLogs(),
        api.getStats(),
      ]);
      setProfiles(p);
      setRules(r);
      setDevices(d);
      setLogs(l);
      setStats(s);
      setMessage("Connected to backend API.");
    } catch (err) {
      setMessage(`API error: ${err.message}`);
    }
  }

  async function evaluate() {
    try {
      const result = await api.evaluate(ctx);
      setActiveProfileId(result.active_profile_id);
      await refreshAll();
    } catch (err) {
      setMessage(`Evaluate failed: ${err.message}`);
    }
  }

  async function createProfile() {
    if (!profileForm.name.trim()) return;
    try {
      await api.createProfile(profileForm);
      setProfileForm({
        name: "",
        description: "",
        actions: { phone_dnd: true, desktop_focus: true, priority_only: true },
      });
      await refreshAll();
    } catch (err) {
      setMessage(`Create profile failed: ${err.message}`);
    }
  }

  async function createRule() {
    if (!ruleForm.profile_id) return;
    try {
      await api.createRule(ruleForm);
      await refreshAll();
    } catch (err) {
      setMessage(`Create rule failed: ${err.message}`);
    }
  }

  async function toggleDevice(id) {
    try {
      await api.toggleDevice(id);
      await refreshAll();
    } catch (err) {
      setMessage(`Device update failed: ${err.message}`);
    }
  }

  async function toggleRule(id) {
    try {
      await api.toggleRule(id);
      await refreshAll();
    } catch (err) {
      setMessage(`Rule update failed: ${err.message}`);
    }
  }

  async function activateProfile(id) {
    try {
      await api.activateProfile(id);
      setActiveProfileId(id);
      await refreshAll();
    } catch (err) {
      setMessage(`Activation failed: ${err.message}`);
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">React + FastAPI Architecture</p>
          <h1>Quiet Hours Manager</h1>
          <p className="sub">Cross-device notification automation with API contracts and rule engine.</p>
          <p className="status">{message}</p>
        </div>
        <div className="stats">
          <div><b>{profiles.find((p) => p.id === activeProfileId)?.name || "Sleep"}</b><span>Active Profile</span></div>
          <div><b>{rules.length}</b><span>Rules</span></div>
          <div><b>{accuracy}%</b><span>Trigger Accuracy</span></div>
        </div>
      </header>

      <nav className="tabs">
        {tabs.map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} className={activeTab === t ? "active" : ""}>{t}</button>
        ))}
      </nav>

      {activeTab === "dashboard" && (
        <section className="panel two">
          <article className="card">
            <h3>Context Simulator</h3>
            <label><input type="checkbox" checked={ctx.meeting} onChange={(e) => setCtx({ ...ctx, meeting: e.target.checked })} /> In Meeting</label>
            <label><input type="checkbox" checked={ctx.office} onChange={(e) => setCtx({ ...ctx, office: e.target.checked })} /> In Office</label>
            <label><input type="checkbox" checked={ctx.sleep} onChange={(e) => setCtx({ ...ctx, sleep: e.target.checked })} /> Sleep</label>
            <label><input type="checkbox" checked={ctx.uncertain} onChange={(e) => setCtx({ ...ctx, uncertain: e.target.checked })} /> Trigger Uncertain</label>
            <button onClick={evaluate}>Evaluate Rules</button>
            <p className="hint">Fail-safe prevents change when context is uncertain.</p>
          </article>
          <article className="card">
            <h3>Devices</h3>
            <ul>
              {devices.map((d) => (
                <li key={d.id}>
                  <b>{d.name}</b> ({d.online ? "online" : "offline"}) - {d.status}
                  <button onClick={() => toggleDevice(d.id)}>{d.online ? "Go Offline" : "Go Online"}</button>
                </li>
              ))}
            </ul>
          </article>
        </section>
      )}

      {activeTab === "profiles" && (
        <section className="panel two">
          <article className="card">
            <h3>Create Profile</h3>
            <input placeholder="Profile name" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
            <input placeholder="Description" value={profileForm.description} onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })} />
            <label><input type="checkbox" checked={profileForm.actions.phone_dnd} onChange={(e) => setProfileForm({ ...profileForm, actions: { ...profileForm.actions, phone_dnd: e.target.checked } })} /> Phone DND</label>
            <label><input type="checkbox" checked={profileForm.actions.desktop_focus} onChange={(e) => setProfileForm({ ...profileForm, actions: { ...profileForm.actions, desktop_focus: e.target.checked } })} /> Desktop Focus</label>
            <label><input type="checkbox" checked={profileForm.actions.priority_only} onChange={(e) => setProfileForm({ ...profileForm, actions: { ...profileForm.actions, priority_only: e.target.checked } })} /> Priority Only</label>
            <button onClick={createProfile}>Save Profile</button>
          </article>
          <article className="card">
            <h3>Profiles</h3>
            <ul>
              {profiles.map((p) => (
                <li key={p.id}>
                  <b>{p.name}</b> - {p.description}
                  <button onClick={() => activateProfile(p.id)}>Activate</button>
                </li>
              ))}
            </ul>
          </article>
        </section>
      )}

      {activeTab === "automations" && (
        <section className="panel two">
          <article className="card">
            <h3>Add Rule</h3>
            <select value={ruleForm.trigger} onChange={(e) => setRuleForm({ ...ruleForm, trigger: e.target.value })}>
              <option value="meeting">meeting</option>
              <option value="office">office</option>
              <option value="sleep">sleep</option>
            </select>
            <select value={ruleForm.profile_id} onChange={(e) => setRuleForm({ ...ruleForm, profile_id: e.target.value })}>
              {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={ruleForm.exception_policy} onChange={(e) => setRuleForm({ ...ruleForm, exception_policy: e.target.value })}>
              <option value="favorites">favorites</option>
              <option value="repeated_calls">repeated_calls</option>
              <option value="family_only">family_only</option>
              <option value="none">none</option>
            </select>
            <button onClick={createRule}>Add Rule</button>
          </article>
          <article className="card">
            <h3>Rules</h3>
            <ul>
              {rules.map((r) => (
                  <li key={r.id}>
                    <b>{r.trigger}</b>{" -> "}
                    {profiles.find((p) => p.id === r.profile_id)?.name || r.profile_id} ({r.exception_policy})
                    <button onClick={() => toggleRule(r.id)}>{r.enabled ? "Disable" : "Enable"}</button>
                  </li>
              ))}
            </ul>
          </article>
        </section>
      )}

      {activeTab === "activity" && (
        <section className="panel one">
          <article className="card">
            <h3>Audit Timeline</h3>
            <ul>
              {logs.map((l) => (
                <li key={l.id}>{new Date(l.timestamp).toLocaleString()} - {l.message}</li>
              ))}
            </ul>
          </article>
        </section>
      )}

      {activeTab === "onboarding" && (
        <section className="panel one">
          <article className="card">
            <h3>Onboarding Checklist</h3>
            {onboardingSteps.map((step, i) => (
              <label key={step}>
                <input
                  type="checkbox"
                  checked={onboarding[i]}
                  onChange={(e) => {
                    const next = [...onboarding];
                    next[i] = e.target.checked;
                    setOnboarding(next);
                  }}
                />
                {step}
              </label>
            ))}
            <p className="hint">Progress: {Math.round((onboarding.filter(Boolean).length / onboarding.length) * 100)}%</p>
          </article>
        </section>
      )}
    </div>
  );
}
