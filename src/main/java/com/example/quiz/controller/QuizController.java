package com.example.quiz.controller;

import org.springframework.web.servlet.view.RedirectView;
import org.springframework.http.HttpStatus;
import com.example.quiz.service.QuizService;
import com.example.quiz.service.VisitorService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.Optional;

@Controller
@RequiredArgsConstructor
public class QuizController {

    private final QuizService quizService;

    private final VisitorService visitorService;

    // 소개·문의·개인정보는 메인 한 곳에서 관리함 (영구 이동)
    @GetMapping({"/about", "/contact", "/privacy-policy"})
    public RedirectView legalPage(HttpServletRequest request) {
        RedirectView view = new RedirectView("https://binaryworld.kr" + request.getRequestURI());
        view.setStatusCode(HttpStatus.MOVED_PERMANENTLY);
        return view;
    }

    @RequestMapping("/")
    public String showQuiz(Model model, HttpServletRequest request, HttpServletResponse response) {
        visitorService.countVisitIfNeeded(request, response, "quiz");
        return "quiz";
    }

    @RequestMapping("/quizStart")
    public String showQuizStart(@RequestParam(name = "category_code", defaultValue = "") String categoryCode, Model model) {
        Optional<String> categoryName = quizService.findCategoryName(categoryCode);
        // 분야 없이 열거나 없는 분야면 빈 문제 화면 대신 첫 화면에서 고르게 함
        if (categoryName.isEmpty()) return "redirect:/";

        model.addAttribute("categoryCode", categoryCode);
        model.addAttribute("categoryName", categoryName.get());
        model.addAttribute("quizList", quizService.getQuizByCategory(categoryCode));

        return "quizStart";
    }

    @RequestMapping("/quizResult")
    public String showQuizResult(@RequestParam("score") int score, Model model) {
        String grade = quizService.getGrade(score);
        String message = quizService.getMessage(score);

        model.addAttribute("score", score);
        model.addAttribute("grade", grade);
        model.addAttribute("message", message);

        return "quizResult";
    }
}
