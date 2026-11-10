/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */
package com.mycompany.pulsepartybus;

import java.util.Scanner;

/**
 *
 * @author masan
 */
public class VibeScoreCalculator
{

    public void scoreCalculator() 
    {
        Scanner input = new Scanner (System.in);
        
        System.out.println("What is the crowd score out of 100 in your opinion? ");
        int crowdScore = Integer.parseInt(input.nextLine());
        
        System.out.println("What is the music score out of 100 in your opinion? ");
        int musicScore = Integer.parseInt(input.nextLine());
        
        System.out.println("What is the atmosphere score out of 100 in your opinion? ");
        int atmosScore = Integer.parseInt(input.nextLine());
        
        // FIX: We now call your method here and pass the inputs into it
        int average = vibeScoreAverage(crowdScore, musicScore, atmosScore);
        
        System.out.print("The average score is: " + average);
    }
    
    public static int vibeScoreAverage (int crowdScore, int musicScore, int atmosScore)
    {
        // FIX: Added 'int' here to declare the local variable properly
        int average = (crowdScore + musicScore + atmosScore) / 3;
        return average;
    }
}
