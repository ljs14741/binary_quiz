package com.example.quiz;

import com.example.quiz.entity.Quiz;
import com.example.quiz.entity.QuizOptions;
import com.example.quiz.repository.QuizRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class QuizControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private QuizRepository quizRepository;

    @Test
    void 문제_화면에_해설이_실려_나간다() throws Exception {
        Quiz quiz = Quiz.builder()
                .categoryCode("science").categoryName("과학상식")
                .question("물의 화학식은?").answerIndex(2).difficulty(1)
                .explanation("H2O")
                .quizOptions(new ArrayList<>())
                .build();
        for (String text : new String[]{"CO2", "H2O"}) {
            QuizOptions option = new QuizOptions();
            option.setQuiz(quiz);
            option.setQuizOption(text);
            quiz.getQuizOptions().add(option);
        }
        quizRepository.save(quiz);

        mockMvc.perform(get("/quizStart").param("category_code", "science"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("\"explanation\":\"H2O\"")));
    }

    @Test
    void 분야_화면은_제목에_분야_이름이_들어간다() throws Exception {
        quizRepository.save(Quiz.builder()
                .categoryCode("history").categoryName("역사상식")
                .question("훈민정음을 만든 왕은?").answerIndex(1).difficulty(1)
                .quizOptions(new ArrayList<>())
                .build());

        mockMvc.perform(get("/quizStart").param("category_code", "history"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("<title>역사상식 퀴즈 10문제 | Binary World</title>")))
                .andExpect(content().string(containsString("훈민정음을 만든 왕은?</h2>")));
    }

    @Test
    void 없는_분야는_첫_화면으로_보낸다() throws Exception {
        mockMvc.perform(get("/quizStart").param("category_code", "none")).andExpect(redirectedUrl("/"));
        mockMvc.perform(get("/quizStart")).andExpect(redirectedUrl("/"));
    }

    // 스크립트에 대괄호 두 개가 붙어 있으면 Thymeleaf 가 식으로 읽어 화면이 중간에 끊김
    @Test
    void 결과_화면이_끝까지_나온다() throws Exception {
        mockMvc.perform(get("/quizResult").param("score", "7"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("showWrongList();")))
                .andExpect(content().string(containsString("</html>")));
    }

    @Test
    void 첫_화면이_끝까지_나온다() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("/quizStart?category_code=history")))
                .andExpect(content().string(containsString("</html>")));
    }
}
