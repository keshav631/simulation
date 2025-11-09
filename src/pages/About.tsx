export default function About() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-brand-800">About AirSense</h1>
      <div className="card p-6">
        <p className="text-slate-700">
          "This prototype demonstrates real-time environmental monitoring and virtual gas separation using simulated sensor data.
          The final system will integrate physical NO₂ sensors and chemical gas separation chambers."
        </p>
      </div>
      <div className="card p-6">
        <h2 className="font-semibold mb-3">Team & Contributors</h2>
        <ul className="list-disc pl-5 text-slate-700 space-y-1">
          <li>Project Lead: Your Name</li>
          <li>UI/UX: Your Teammate</li>
          <li>Embedded & Sensors: Contributor Name</li>
          <li>Advisor: Faculty Mentor</li>
        </ul>
      </div>
    </div>
  )
}


