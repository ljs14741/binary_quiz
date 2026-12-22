package com.example.quiz.controller;

import com.example.quiz.service.VersusService;
import com.example.quiz.service.VisitorService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
@RequiredArgsConstructor
public class VersusController {

    private final VersusService versusService;

    private final VisitorService visitorService;

    @Value("${kakao.js-key:}")
    private String kakaoJsKey;

    // a·b 는 친구가 보낸 문제의 항목 id. 이상한 값이 와도 오류 화면 대신 일반 시작이 되게 문자열로 받음
    @GetMapping("/versus")
    public String showVersus(@RequestParam(required = false) String a, @RequestParam(required = false) String b,
                             Model model, HttpServletRequest request, HttpServletResponse response) {
        visitorService.countVisitIfNeeded(request, response, "quiz");
        model.addAttribute("items", versusService.findItems());
        model.addAttribute("questions", versusService.findQuestions());
        model.addAttribute("shared", versusService.findShared(a, b).orElse(null));
        model.addAttribute("kakaoJsKey", kakaoJsKey);
        return "versus";
    }
}
