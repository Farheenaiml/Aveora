import json
import unittest
from unittest.mock import patch

from app import core, extras


def make_user(claimed, summary):
    user = core.new_user()
    user["profile"].update({
        "target_role": "Full-Stack Developer",
        "target_roles": ["Full-Stack Developer"],
        "resume_summary": summary,
        "hours_per_week": 6,
    })
    user["claimed"] = claimed
    return user


class PersonalizedCareerDataTests(unittest.TestCase):
    def test_role_priorities_change_with_profile_skill_evidence(self):
        def personalized_output(_system, payload):
            context = json.loads(payload)
            claimed = set(context["claimed_skills"])
            return {"priorities": {
                role: {skill: 10 if skill in claimed else 2 for skill in skills}
                for role, skills in context["role_reference_skills"].items()
            }}

        frontend = make_user(["React", "JavaScript", "HTML/CSS"], "Frontend portfolio projects.")
        data = make_user(["Python", "SQL", "Pandas"], "Analytics coursework and data projects.")
        with patch.object(core.llm, "chat_json", side_effect=personalized_output):
            frontend_gap = core.gap(frontend)
            data_gap = core.gap(data)

        frontend_react = next(row for row in frontend_gap["gaps"] if row["skill"] == "React")
        data_react = next(row for row in data_gap["gaps"] if row["skill"] == "React")
        self.assertEqual(frontend_react["weight"], 10)
        self.assertEqual(data_react["weight"], 2)
        self.assertEqual(frontend_gap["priority_source"], "llm")

    def test_priorities_fall_back_to_reference_values_without_llm(self):
        user = make_user(["React"], "A short resume summary.")
        with patch.object(core.llm, "chat_json", side_effect=RuntimeError("offline")):
            result = core.gap(user)

        self.assertEqual(result["priority_source"], "fallback")
        self.assertNotIn("trend", result)
        self.assertEqual(
            next(row["weight"] for row in result["gaps"] if row["skill"] == "React"),
            core.MARKET["Full-Stack Developer"]["React"],
        )

    def test_simulator_task_uses_profile_specific_generation(self):
        user = make_user(["React", "JavaScript"], "Built a small accessibility-focused web app.")
        task = {"title": "Accessible product dashboard", "brief": "Build an accessible dashboard using React.",
                "keywords": ["accessibility", "react", "testing"]}
        with patch.object(core, "personalized_priorities", return_value=({"Full-Stack Developer": {"React": 8}}, "llm")), \
                patch.object(core, "gap", return_value={"top3": ["Accessibility", "React"]}), \
                patch.object(core.llm, "chat_json", return_value={"task": task}) as chat:
            result = core.sim_task("Full-Stack Developer", user)

        self.assertEqual(result["title"], task["title"])
        self.assertEqual(result["personalization_source"], "llm")
        payload = json.loads(chat.call_args.args[1])
        self.assertEqual(payload["profile"]["resume_summary"], user["profile"]["resume_summary"])
        self.assertEqual(payload["priority_gaps"], ["Accessibility", "React"])

    def test_project_recommendations_use_profile_and_priority_gaps(self):
        user = make_user(["React"], "Built an accessibility-focused dashboard.")
        projects = [{
            "title": f"Profile project {index}",
            "level": level,
            "skills": ["React", "Accessibility"],
            "est_hours": 10 + index,
            "description": "Build an accessible project.",
            "why": "Practices a priority gap from this profile.",
            "features": ["Keyboard navigation", "Responsive layout"],
            "portfolio_value": "A portfolio-ready project.",
        } for index, level in enumerate(["Beginner", "Intermediate", "Advanced"])]

        def generate(_system, payload, _fallback, _validate):
            context = json.loads(payload)
            self.assertEqual(context["profile"]["resume_summary"], user["profile"]["resume_summary"])
            self.assertEqual(context["priority_gaps"], ["Accessibility", "React"])
            return {"projects": projects}, "llm"

        with patch.object(extras.core, "gap", return_value={
            "role": "Full-Stack Developer", "top3": ["Accessibility", "React"], "priority_source": "llm",
        }), patch.object(extras.core, "ai_with_source", side_effect=generate):
            result = extras.projects(user)

        self.assertEqual(result["generation_source"], "llm")
        self.assertEqual(result["projects"][0]["title"], "Profile project 0")
        self.assertEqual(result["projects"][0]["fills_gaps"], ["React", "Accessibility"])
        self.assertTrue(result["projects"][0]["start_here"])

    def test_priority_cache_invalidates_when_resume_summary_changes(self):
        user = make_user(["React"], "Original summary.")
        def personalized_output(_system, payload):
            context = json.loads(payload)
            return {"priorities": {
                role: {skill: 5 for skill in skills}
                for role, skills in context["role_reference_skills"].items()
            }}

        with patch.object(core.llm, "chat_json", side_effect=personalized_output) as chat:
            core.personalized_priorities(user)
            core.personalized_priorities(user)
            user["profile"]["resume_summary"] = "Updated with analytics projects."
            core.personalized_priorities(user)

        self.assertEqual(chat.call_count, 2)


if __name__ == "__main__":
    unittest.main()
