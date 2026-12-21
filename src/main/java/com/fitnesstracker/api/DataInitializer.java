package com.fitnesstracker.api;

import com.fitnesstracker.api.model.ExerciseTarget;
import com.fitnesstracker.api.repository.ExerciseTargetRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger logger = LoggerFactory.getLogger(DataInitializer.class);
    private static final Map<String, Integer> EXISTING_DEFAULT_REPS = Map.of(
            "Bulgarian Split Squat", 10,
            "Pull-ups", 8
    );

    private final ExerciseTargetRepository targetRepo;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public DataInitializer(ExerciseTargetRepository targetRepo) {
        this.targetRepo = targetRepo;
    }

    @Override
    public void run(String... args) throws Exception {
        int inserted = 0;
        try (InputStream input = new ClassPathResource("exercises.json").getInputStream()) {
            JsonNode exercises = objectMapper.readTree(input);
            if (!exercises.isArray()) {
                throw new IllegalStateException("exercises.json must contain a JSON array.");
            }

            for (JsonNode exercise : exercises) {
                String name = exercise.path("name").asText(null);
                String muscleGroup = exercise.path("muscleGroup").asText(null);
                if (name == null || name.isBlank()) {
                    throw new IllegalStateException("Each built-in exercise must have a name.");
                }

                if (targetRepo.findByNameIgnoreCase(name).isEmpty()) {
                    int reps = EXISTING_DEFAULT_REPS.getOrDefault(name, 8);
                    ExerciseTarget target = new ExerciseTarget(name, 3, reps);
                    target.setMuscleGroup(muscleGroup);
                    targetRepo.save(target);
                    inserted++;
                }
            }
        }
        logger.info("Inserted {} built-in exercises.", inserted);
    }
}