import { AddJob } from "@/actions/addJob";

export default function FormCard() {
  return (
    <form action={AddJob} className="max-w-xl mx-auto p-6 bg-white border border-gray-200 rounded-lg shadow-md">
      <div className="mb-4">
        <label className="label">Subject</label>
        <input name="subject" type="text" className="field" required/>
      </div>
      <div className="mb-4">
        <label className="label">Body</label>
        <textarea name="body" className="field emailBody" required />
      </div>
      <button type="submit" className="button">
        Submit
      </button>
    </form>
  );
}